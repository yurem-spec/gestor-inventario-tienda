import { Router } from 'express';
import CategoriaModel from '../models/categoria.model.js';
import { verificarToken } from '../middleware/auth.middleware.js';
import { verificarRol } from '../middleware/role.middleware.js';

const router = Router();

function esObjetoPlano(valor) {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

function validarCategoriaBody(body, { exigirEstado = false } = {}) {
  if (!esObjetoPlano(body)) {
    return 'El cuerpo de la petición debe ser un objeto JSON válido';
  }

  if (typeof body.nombre !== 'string' || !body.nombre.trim()) {
    return 'El nombre de la categoría es obligatorio y debe ser texto';
  }
  const nombre = body.nombre.trim();
  if (nombre.length > 100) {
    return 'El nombre de la categoría no puede superar los 100 caracteres';
  }

  let descripcion = null;
  if (body.descripcion !== undefined && body.descripcion !== null) {
    if (typeof body.descripcion !== 'string') {
      return 'La descripción debe ser una cadena de texto';
    }
    if (body.descripcion.length > 500) {
      return 'La descripción no puede superar los 500 caracteres';
    }
    descripcion = body.descripcion.trim() || null;
  }

  let estado;
  if (body.estado !== undefined) {
    if (typeof body.estado !== 'string' || !['activo', 'inactivo'].includes(body.estado)) {
      return "El estado debe ser 'activo' o 'inactivo'";
    }
    estado = body.estado;
  } else if (exigirEstado) {
    estado = 'activo';
  }

  return { ok: true, value: { nombre, descripcion, estado } };
}

router.use(verificarToken);

router.get('/', async (req, res, next) => {
  try {
    const incluirInactivas = req.query.incluirInactivas === 'true';
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const categorias = await CategoriaModel.findAll({ incluirInactivas, q });
    res.json({ ok: true, data: categorias });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ ok: false, message: 'ID de categoría inválido' });
    }

    const categoria = await CategoriaModel.findById(id);
    if (!categoria) {
      return res.status(404).json({ ok: false, message: 'Categoría no encontrada' });
    }

    res.json({ ok: true, data: categoria });
  } catch (error) {
    next(error);
  }
});

router.post('/', verificarRol(1), async (req, res, next) => {
  try {
    const validacion = validarCategoriaBody(req.body);
    if (typeof validacion === 'string') {
      return res.status(400).json({ ok: false, message: validacion });
    }

    const creada = await CategoriaModel.create(validacion.value);
    res.status(201).json({ ok: true, message: 'Categoría creada', data: creada });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ ok: false, message: 'Ya existe una categoría con ese nombre' });
    }
    next(error);
  }
});

router.put('/:id', verificarRol(1), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ ok: false, message: 'ID de categoría inválido' });
    }

    const validacion = validarCategoriaBody(req.body);
    if (typeof validacion === 'string') {
      return res.status(400).json({ ok: false, message: validacion });
    }

    const resultado = await CategoriaModel.update(id, validacion.value);
    if (resultado.status === 'not_found') {
      return res.status(404).json({ ok: false, message: 'Categoría no encontrada' });
    }
    if (resultado.status === 'has_active_products') {
      return res.status(409).json({
        ok: false,
        message: 'No se puede desactivar la categoría mientras tenga productos activos asociados'
      });
    }

    res.json({ ok: true, message: 'Categoría actualizada', data: resultado.data });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ ok: false, message: 'Ya existe una categoría con ese nombre' });
    }
    next(error);
  }
});

router.delete('/:id', verificarRol(1), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ ok: false, message: 'ID de categoría inválido' });
    }

    const resultado = await CategoriaModel.deactivate(id);
    if (resultado.status === 'not_found') {
      return res.status(404).json({ ok: false, message: 'Categoría no encontrada' });
    }
    if (resultado.status === 'has_active_products') {
      return res.status(409).json({
        ok: false,
        message: 'No se puede desactivar la categoría porque tiene productos activos asociados'
      });
    }

    res.json({ ok: true, message: 'Categoría desactivada', data: resultado.data });
  } catch (error) {
    next(error);
  }
});

export default router;