
import db from '../config/db.js';

// Error controlado para reglas de negocio de ventas
class ErrorVenta extends Error {
    constructor(mensaje) {
        super(mensaje);
        this.name = 'ErrorVenta';
        this.codigo = 'ERROR_VENTA';
    }
}

// Registrar una venta y descontar el stock
export const registrarVenta = async (usuario_id, productos, observacion) => {
    const conexion = await db.getConnection();

    try {
        await conexion.beginTransaction();

        // Verificar que el usuario exista y esté activo
        const [usuarios] = await conexion.query(`
            SELECT id
            FROM usuarios
            WHERE id = ? AND estado = 'activo'
            FOR UPDATE
        `, [usuario_id]);

        if (usuarios.length === 0) {
            throw new ErrorVenta('El usuario no existe o está inactivo');
        }

        // Validar que existan productos
        if (!Array.isArray(productos) || productos.length === 0) {
            throw new ErrorVenta('La venta debe contener al menos un producto');
        }

        // Agrupar productos repetidos
        const productosAgrupados = new Map();

        for (const item of productos) {
            if (
                !item ||
                !Number.isInteger(item.producto_id) ||
                item.producto_id <= 0 ||
                !Number.isInteger(item.cantidad) ||
                item.cantidad <= 0
            ) {
                throw new ErrorVenta('Los productos deben tener un ID válido y una cantidad mayor a cero');
            }

            const cantidadActual =
                productosAgrupados.get(item.producto_id) || 0;

            const nuevaCantidad = cantidadActual + item.cantidad;

            if (!Number.isSafeInteger(nuevaCantidad)) {
                throw new ErrorVenta('La cantidad solicitada es demasiado grande');
            }

            productosAgrupados.set(item.producto_id, nuevaCantidad);
        }

        let totalCentavos = 0;
        const detalles = [];

        // Verificar productos y stock disponible
        for (const [producto_id, cantidad] of productosAgrupados) {
            const [rows] = await conexion.query(`
                SELECT id, nombre, precio_venta, stock
                FROM productos
                WHERE id = ? AND estado = 'activo'
                FOR UPDATE
            `, [producto_id]);

            if (rows.length === 0) {
                throw new ErrorVenta(`El producto ${producto_id} no existe o está inactivo`);
            }

            const producto = rows[0];
            const stockDisponible = Number(producto.stock);

            if (stockDisponible < cantidad) {
                throw new ErrorVenta(`Stock insuficiente para ${producto.nombre}. Disponible: ${stockDisponible}`);
            }

            // Calcular precio en centavos
            const precioCentavos = Math.round(
                Number(producto.precio_venta) * 100
            );

            if (
                !Number.isSafeInteger(precioCentavos) ||
                precioCentavos <= 0
            ) {
                throw new ErrorVenta(`El precio de ${producto.nombre} no es válido`);
            }

            const subtotalCentavos = precioCentavos * cantidad;

            if (!Number.isSafeInteger(subtotalCentavos)) {
                throw new ErrorVenta('El subtotal de la venta es demasiado grande');
            }

            totalCentavos += subtotalCentavos;

            if (!Number.isSafeInteger(totalCentavos)) {
                throw new ErrorVenta('El total de la venta es demasiado grande');
            }

            detalles.push({
                producto_id: producto.id,
                nombre: producto.nombre,
                cantidad,
                precio_unitario: precioCentavos / 100,
                subtotal: subtotalCentavos / 100
            });
        }

        const total = totalCentavos / 100;

        // Registrar cabecera de la venta
        const [venta] = await conexion.query(`
            INSERT INTO ventas (usuario_id, total, observacion)
            VALUES (?, ?, ?)
        `, [usuario_id, total, observacion || null]);

        // Registrar detalles y descontar stock
        for (const detalle of detalles) {
            await conexion.query(`
                INSERT INTO detalle_ventas
                (venta_id, producto_id, cantidad, precio_unitario, subtotal)
                VALUES (?, ?, ?, ?, ?)
            `, [
                venta.insertId,
                detalle.producto_id,
                detalle.cantidad,
                detalle.precio_unitario,
                detalle.subtotal
            ]);

            // Descontar stock verificando que sea suficiente
            const [actualizacion] = await conexion.query(`
                UPDATE productos
                SET stock = stock - ?
                WHERE id = ? AND stock >= ?
            `, [
                detalle.cantidad,
                detalle.producto_id,
                detalle.cantidad
            ]);

            if (actualizacion.affectedRows !== 1) {
                throw new Error(
                    `No se pudo actualizar el stock de ${detalle.nombre}`
                );
            }
        }

        // Confirmar transacción
        await conexion.commit();

        return {
            id: venta.insertId,
            usuario_id,
            total,
            observacion: observacion || null,
            detalles
        };

    }catch (error) {
        // Revertir todos los cambios ante cualquier error
        try {
            await conexion.rollback();
        } catch (errorRollback) {
            console.error(
                'Error al revertir la transacción:',
                errorRollback.message
            );
        }

        throw error;

    } finally {
        // Liberar conexión
        conexion.release();
    }
};

// Listar todas las ventas
export const listarVentas = async () => {
    const [rows] = await db.query(`
        SELECT
            v.id,
            v.usuario_id,
            CONCAT(u.nombre, ' ', u.apellido) AS usuario,
            v.total,
            v.observacion,
            v.fecha
        FROM ventas v
        INNER JOIN usuarios u ON v.usuario_id = u.id
        ORDER BY v.fecha DESC
    `);

    return rows;
};

// Buscar una venta por su ID
export const buscarVentaPorId = async (id) => {
    const [ventas] = await db.query(`
        SELECT
            v.id,
            v.usuario_id,
            CONCAT(u.nombre, ' ', u.apellido) AS usuario,
            v.total,
            v.observacion,
            v.fecha
        FROM ventas v
        INNER JOIN usuarios u ON v.usuario_id = u.id
        WHERE v.id = ?
    `, [id]);

    if (ventas.length === 0) {
        return null;
    }

    const [detalles] = await db.query(`
        SELECT
            dv.id,
            dv.producto_id,
            p.nombre AS producto,
            dv.cantidad,
            dv.precio_unitario,
            dv.subtotal
        FROM detalle_ventas dv
        INNER JOIN productos p ON dv.producto_id = p.id
        WHERE dv.venta_id = ?
    `, [id]);

    return {
        ...ventas[0],
        detalles
    };
};
