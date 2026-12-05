import { Router } from 'express';
import ProductoModel from '../models/producto.model.js';

const router = Router();

function validarProductoPayload(body, esActualizacion = false) {
  const {
    codigo,
    nombre,
    categoria_id,
    precio_compra,
    precio_venta,
    stock,
    stock_minimo,
    estado
  } = body;

  if (!codigo || !String(codigo).trim()) return 'El código del producto es obligatorio';
  if (!nombre || !String(nombre).trim()) return 'El nombre del producto es obligatorio';

  const catId = Number(categoria_id);
  if (!Number.isInteger(catId) || catId <= 0) return 'La categoría es obligatoria';

  const compra = precio_compra === undefined ? 0 : Number(precio_compra);
  const venta = Number(precio_venta);
  if (Number.isNaN(compra) || compra < 0) return 'El precio de compra no puede ser negativo';
  if (Number.isNaN(venta) || venta <= 0) return 'El precio de venta debe ser mayor a 0';

  const stk = stock === undefined ? 0 : Number(stock);
  const minStk = stock_minimo === undefined ? 5 : Number(stock_minimo);
  if (!Number.isInteger(stk) || stk < 0) return 'El stock debe ser un entero mayor o igual a 0';
  if (!Number.isInteger(minStk) || minStk < 0) return 'El stock mínimo debe ser un entero mayor o igual a 0';

  if (estado && !['activo', 'inactivo'].includes(estado)) return 'Estado inválido';

  if (esActualizacion && stock === undefined) return 'El stock es obligatorio al actualizar';
  return null;
}

router.get('/stock-bajo', async (req, res, next) => {
  try {
    const productos = await ProductoModel.findLowStock();
    res.json({ ok: true, count: productos.length, data: productos });
  } catch (error) {
    next(error);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const { q, categoria_id } = req.query;
    const categoriaId = categoria_id ? Number(categoria_id) : undefined;
    const productos = await ProductoModel.findAll({ q, categoriaId });
    res.json({ ok: true, data: productos });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ ok: false, message: 'ID de producto inválido' });
    }
    const producto = await ProductoModel.findById(id);
    if (!producto) {
      return res.status(404).json({ ok: false, message: 'Producto no encontrado' });
    }
    res.json({ ok: true, data: producto });
  } catch (error) {
    next(error);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const errorMsg = validarProductoPayload(req.body, false);
    if (errorMsg) {
      return res.status(400).json({ ok: false, message: errorMsg });
    }

    const creado = await ProductoModel.create({
      ...req.body,
      categoria_id: Number(req.body.categoria_id),
      precio_compra: req.body.precio_compra !== undefined ? Number(req.body.precio_compra) : 0,
      precio_venta: Number(req.body.precio_venta),
      stock: req.body.stock !== undefined ? Number(req.body.stock) : 0,
      stock_minimo: req.body.stock_minimo !== undefined ? Number(req.body.stock_minimo) : 5
    });

    res.status(201).json({ ok: true, message: 'Producto creado', data: creado });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ ok: false, message: 'Ya existe un producto con ese código' });
    }
    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({ ok: false, message: 'La categoría indicada no existe' });
    }
    next(error);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ ok: false, message: 'ID de producto inválido' });
    }
    const errorMsg = validarProductoPayload(req.body, true);
    if (errorMsg) {
      return res.status(400).json({ ok: false, message: errorMsg });
    }

    const actualizado = await ProductoModel.update(id, {
      ...req.body,
      categoria_id: Number(req.body.categoria_id),
      precio_compra: Number(req.body.precio_compra),
      precio_venta: Number(req.body.precio_venta),
      stock: Number(req.body.stock),
      stock_minimo: Number(req.body.stock_minimo)
    });

    if (!actualizado) {
      return res.status(404).json({ ok: false, message: 'Producto no encontrado' });
    }
    res.json({ ok: true, message: 'Producto actualizado', data: actualizado });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ ok: false, message: 'Ya existe un producto con ese código' });
    }
    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({ ok: false, message: 'La categoría indicada no existe' });
    }
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ ok: false, message: 'ID de producto inválido' });
    }
    const eliminado = await ProductoModel.remove(id);
    if (!eliminado) {
      return res.status(404).json({ ok: false, message: 'Producto no encontrado' });
    }
    res.json({ ok: true, message: 'Producto eliminado' });
  } catch (error) {
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({
        ok: false,
        message: 'No se puede eliminar el producto porque tiene movimientos registrados'
      });
    }
    next(error);
  }
});

export default router;