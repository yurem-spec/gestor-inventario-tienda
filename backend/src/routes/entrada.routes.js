import { Router } from 'express';
import EntradaModel from '../models/entrada.model.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const entradas = await EntradaModel.findAll();
    res.json({ ok: true, data: entradas });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ ok: false, message: 'ID de entrada inválido' });
    }
    const entrada = await EntradaModel.findById(id);
    if (!entrada) {
      return res.status(404).json({ ok: false, message: 'Entrada no encontrada' });
    }
    res.json({ ok: true, data: entrada });
  } catch (error) {
    next(error);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const usuarioId = Number(req.body.usuario_id || (req.user && req.user.id));
    const { observacion, detalles } = req.body;

    if (!Number.isInteger(usuarioId) || usuarioId <= 0) {
      return res.status(400).json({ ok: false, message: 'usuario_id válido es obligatorio' });
    }
    if (!Array.isArray(detalles) || detalles.length === 0) {
      return res.status(400).json({
        ok: false,
        message: 'La entrada debe incluir al menos un producto en detalles'
      });
    }

    for (const item of detalles) {
      const prodId = Number(item.producto_id);
      const cant = Number(item.cantidad);
      const costo = Number(item.costo_unitario);

      if (!Number.isInteger(prodId) || prodId <= 0) {
        return res.status(400).json({ ok: false, message: 'Cada detalle debe tener producto_id válido' });
      }
      if (!Number.isInteger(cant) || cant <= 0) {
        return res.status(400).json({ ok: false, message: 'La cantidad debe ser un entero mayor a 0' });
      }
      if (Number.isNaN(costo) || costo < 0) {
        return res.status(400).json({ ok: false, message: 'El costo unitario no puede ser negativo' });
      }
    }

    const creada = await EntradaModel.create({
      usuario_id: usuarioId,
      observacion: observacion || null,
      detalles
    });

    res.status(201).json({ ok: true, message: 'Entrada registrada y stock actualizado', data: creada });
  } catch (error) {
    next(error);
  }
});

export default router;