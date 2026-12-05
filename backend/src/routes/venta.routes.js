
import express from 'express';

import {
    registrarVenta,
    listarVentas,
    buscarVentaPorId
} from '../models/venta.model.js';

import verificarToken from '../middleware/auth.middleware.js';
import verificarRol from '../middleware/role.middleware.js';

const router = express.Router();

// Validar ID
const validarId = (id) => {
    return /^[1-9]\d*$/.test(id);
};

// Registrar una venta
router.post('/', verificarToken, verificarRol(1, 2), async (req, res) => {
    try {

        // Validar cuerpo de la solicitud
        if (
            !req.body ||
            typeof req.body !== 'object' ||
            Array.isArray(req.body)
        ) {
            return res.status(400).json({
                mensaje: 'El cuerpo de la solicitud no es válido'
            });
        }

        const { productos, observacion } = req.body;

        // Validar productos
        if (!Array.isArray(productos) || productos.length === 0) {
            return res.status(400).json({
                mensaje: 'Debe incluir al menos un producto en la venta'
            });
        }

        // Validar observacion
        if (
            observacion !== undefined &&
            observacion !== null &&
            (typeof observacion !== 'string' || observacion.length > 10000)
        ) {
            return res.status(400).json({
                mensaje: 'La observacion debe ser un texto de máximo 10000 caracteres'
            });
        }

        // Validar cada producto
        for (const item of productos) {
            if (
                !item ||
                !Number.isSafeInteger(item.producto_id) ||
                item.producto_id <= 0 ||
                !Number.isSafeInteger(item.cantidad) ||
                item.cantidad <= 0
            ) {
                return res.status(400).json({
                    mensaje: 'Cada producto debe tener un ID válido y una cantidad entera mayor a cero'
                });
            }
        }

        // Registrar venta
        const venta = await registrarVenta(
            req.usuario.id,
            productos,
            observacion
        );

        return res.status(201).json({
            mensaje: 'Venta registrada correctamente',
            venta
        });

    } catch (error) {
        console.error('Error al registrar venta:', error.message);

        if (error.codigo === 'ERROR_VENTA') {
            return res.status(400).json({
                mensaje: error.message
            });
        }

        return res.status(500).json({
            mensaje: 'Error interno al registrar la venta'
        });
    }
});

// Listar todas las ventas (solo Administrador)
router.get('/', verificarToken, verificarRol(1), async (req, res) => {
    try {
        const ventas = await listarVentas();

        return res.status(200).json({
            mensaje: 'Ventas obtenidas correctamente',
            total: ventas.length,
            ventas
        });

    } catch (error) {
        console.error('Error al listar ventas:', error.message);

        return res.status(500).json({
            mensaje: 'Error interno al obtener las ventas'
        });
    }
});

// Consultar una venta por ID (solo Administrador)
router.get('/:id', verificarToken, verificarRol(1), async (req, res) => {
    try {
        const { id } = req.params;

        // Validar ID
        if (!validarId(id)) {
            return res.status(400).json({
                mensaje: 'El ID de la venta no es válido'
            });
        }

        // Buscar venta
        const venta = await buscarVentaPorId(id);

        if (!venta) {
            return res.status(404).json({
                mensaje: 'La venta solicitada no existe'
            });
        }

        return res.status(200).json({
            mensaje: 'Venta obtenida correctamente',
            venta
        });

    } catch (error) {
        console.error('Error al consultar venta:', error.message);

        return res.status(500).json({
            mensaje: 'Error interno al consultar la venta'
        });
    }
});

export default router;
