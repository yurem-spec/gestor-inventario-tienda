import { Router } from 'express';
import CategoriaModel from '../models/categoria.model.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const { q } = req.query;
    const categorias = q
      ? await CategoriaModel.searchByName(q)
      : await CategoriaModel.findAll();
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

router.post('/', async (req, res, next) => {
  try {
    const { nombre, descripcion, estado } = req.body;
    if (!nombre || !nombre.trim()) {
      return res.status(400).json({ ok: false, message: 'El nombre de la categoría es obligatorio' });
    }
    if (estado && !['activo', 'inactivo'].includes(estado)) {
      return res.status(400).json({ ok: false, message: 'Estado inválido' });
    }

    const creada = await CategoriaModel.create({ nombre, descripcion, estado });
    res.status(201).json({ ok: true, message: 'Categoría creada', data: creada });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ ok: false, message: 'Ya existe una categoría con ese nombre' });
    }
    next(error);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { nombre, descripcion, estado } = req.body;
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ ok: false, message: 'ID de categoría inválido' });
    }
    if (!nombre || !nombre.trim()) {
      return res.status(400).json({ ok: false, message: 'El nombre de la categoría es obligatorio' });
    }
    if (estado && !['activo', 'inactivo'].includes(estado)) {
      return res.status(400).json({ ok: false, message: 'Estado inválido' });
    }

    const actualizada = await CategoriaModel.update(id, { nombre, descripcion, estado });
    if (!actualizada) {
      return res.status(404).json({ ok: false, message: 'Categoría no encontrada' });
    }
    res.json({ ok: true, message: 'Categoría actualizada', data: actualizada });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ ok: false, message: 'Ya existe una categoría con ese nombre' });
    }
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ ok: false, message: 'ID de categoría inválido' });
    }
    const eliminada = await CategoriaModel.remove(id);
    if (!eliminada) {
      return res.status(404).json({ ok: false, message: 'Categoría no encontrada' });
    }
    res.json({ ok: true, message: 'Categoría eliminada' });
  } catch (error) {
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({
        ok: false,
        message: 'No se puede eliminar la categoría porque tiene productos asociados'
      });
    }
    next(error);
  }
});

export default router;