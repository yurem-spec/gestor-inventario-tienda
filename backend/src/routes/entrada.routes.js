
import { Router } from 'express';
import EntradaModel from '../models/entrada.model.js';
import { verificarToken } from '../middleware/auth.middleware.js';
import { verificarRol } from '../middleware/role.middleware.js';

const router = Router();

const MAX_ENTERO = 2147483647;
const MAX_DECIMAL_10_2 = 99999999.99;
const MAX_SUBTOTAL_CENTS = 9999999999;

function esObjetoPlano(valor) {
  return (
    typeof valor === 'object' &&
    valor !== null &&
    !Array.isArray(valor)
  );
}

function parsearCostoCents(valor) {
  if (
    (typeof valor !== 'number' && typeof valor !== 'string') ||
    (typeof valor === 'string' && !valor.trim())
  ) {
    return { error: 'El costo unitario debe ser un número válido' };
  }

  const numero = Number(valor);

  if (!Number.isFinite(numero) || numero < 0) {
    return {
      error: 'El costo unitario debe ser mayor o igual a cero'
    };
  }

  if (numero > MAX_DECIMAL_10_2) {
    return {
      error: 'El costo unitario excede el máximo permitido'
    };
  }

  const cents = Math.round(numero * 100);

  if (Math.abs(numero * 100 - cents) > 1e-7) {
    return {
      error: 'El costo unitario solo puede tener hasta dos decimales'
    };
  }

  return { cents };
}

router.use(verificarToken);

// Listar entradas
router.get('/', async (req, res, next) => {
  try {
    const entradas = await EntradaModel.findAll();

    res.json({
      ok: true,
      data: entradas
    });
  } catch (error) {
    next(error);
  }
});

// Consultar entrada por ID
router.get('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    if (
      !Number.isSafeInteger(id) ||
      id <= 0 ||
      id > MAX_ENTERO
    ) {
      return res.status(400).json({
        ok: false,
        message: 'ID de entrada inválido'
      });
    }

    const entrada = await EntradaModel.findById(id);

    if (!entrada) {
      return res.status(404).json({
        ok: false,
        message: 'Entrada no encontrada'
      });
    }

    res.json({
      ok: true,
      data: entrada
    });
  } catch (error) {
    next(error);
  }
});

// Registrar entrada: solo administrador
router.post('/', verificarRol(1), async (req, res, next) => {
  try {
    if (!esObjetoPlano(req.body)) {
      return res.status(400).json({
        ok: false,
        message: 'El cuerpo de la petición debe ser un objeto JSON válido'
      });
    }

    const usuarioId = Number(req.usuario?.id);

    if (
      !Number.isSafeInteger(usuarioId) ||
      usuarioId <= 0 ||
      usuarioId > MAX_ENTERO
    ) {
      return res.status(401).json({
        ok: false,
        message: 'Usuario autenticado inválido'
      });
    }

    let observacion = null;

    if (
      req.body.observacion !== undefined &&
      req.body.observacion !== null
    ) {
      if (typeof req.body.observacion !== 'string') {
        return res.status(400).json({
          ok: false,
          message: 'La observación debe ser texto'
        });
      }

      if (req.body.observacion.length > 500) {
        return res.status(400).json({
          ok: false,
          message: 'La observación no puede superar los 500 caracteres'
        });
      }

      observacion = req.body.observacion.trim() || null;
    }

    const { detalles } = req.body;

    if (!Array.isArray(detalles) || detalles.length === 0) {
      return res.status(400).json({
        ok: false,
        message: 'La entrada debe incluir al menos un producto'
      });
    }

    if (detalles.length > 100) {
      return res.status(400).json({
        ok: false,
        message: 'Una entrada no puede contener más de 100 detalles'
      });
    }

    const detallesValidados = [];

    for (const item of detalles) {
      if (!esObjetoPlano(item)) {
        return res.status(400).json({
          ok: false,
          message: 'Cada detalle debe ser un objeto válido'
        });
      }

      const productoId = Number(item.producto_id);

      if (
        !Number.isSafeInteger(productoId) ||
        productoId <= 0 ||
        productoId > MAX_ENTERO
      ) {
        return res.status(400).json({
          ok: false,
          message: 'Cada detalle debe tener un producto_id válido'
        });
      }

      const cantidad = Number(item.cantidad);

      if (
        !Number.isSafeInteger(cantidad) ||
        cantidad <= 0 ||
        cantidad > MAX_ENTERO
      ) {
        return res.status(400).json({
          ok: false,
          message: 'La cantidad debe ser un entero positivo válido'
        });
      }

      const costoRes = parsearCostoCents(item.costo_unitario);

      if (costoRes.error) {
        return res.status(400).json({
          ok: false,
          message: costoRes.error
        });
      }

      const subtotalCents = cantidad * costoRes.cents;

      if (
        !Number.isSafeInteger(subtotalCents) ||
        subtotalCents > MAX_SUBTOTAL_CENTS
      ) {
        return res.status(400).json({
          ok: false,
          message: 'El subtotal del producto supera el máximo permitido'
        });
      }

      detallesValidados.push({
        producto_id: productoId,
        cantidad,
        costo_unitario_cents: costoRes.cents
      });
    }

    const creada = await EntradaModel.create({
      usuario_id: usuarioId,
      observacion,
      detalles: detallesValidados
    });

    res.status(201).json({
      ok: true,
      message: 'Entrada registrada y stock actualizado correctamente',
      data: creada
    });
  } catch (error) {
    next(error);
  }
});

export default router;
