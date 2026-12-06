
import { Router } from 'express';
import ProductoModel from '../models/producto.model.js';
import { verificarToken } from '../middleware/auth.middleware.js';
import { verificarRol } from '../middleware/role.middleware.js';

const router = Router();

const MAX_DECIMAL_10_2 = 99999999.99;
const MAX_STOCK = 2147483647;

function esObjetoPlano(valor) {
  return (
    typeof valor === 'object' &&
    valor !== null &&
    !Array.isArray(valor)
  );
}

function parsearDecimalDosDecimales(
  valor,
  { permitirCero = true } = {}
) {
  if (
    (typeof valor !== 'number' && typeof valor !== 'string') ||
    (typeof valor === 'string' && !valor.trim())
  ) {
    return { error: 'Debe ser un número válido' };
  }

  const numero = Number(valor);

  if (!Number.isFinite(numero)) {
    return { error: 'Debe ser un número finito' };
  }

  const cents = Math.round(numero * 100);

  if (Math.abs(numero * 100 - cents) > 1e-7) {
    return { error: 'Solo se permiten hasta dos decimales' };
  }

  if (numero > MAX_DECIMAL_10_2) {
    return { error: 'El importe supera el máximo permitido' };
  }

  if (permitirCero ? numero < 0 : numero <= 0) {
    return {
      error: permitirCero
        ? 'El importe no puede ser negativo'
        : 'El importe debe ser mayor que cero'
    };
  }

  return {
    value: Number((cents / 100).toFixed(2))
  };
}

function validarProductoBody(body) {
  if (!esObjetoPlano(body)) {
    return 'El cuerpo de la petición debe ser un objeto JSON válido';
  }

  // El precio de compra se administra mediante las entradas.
  if (Object.hasOwn(body, 'precio_compra')) {
    return 'El precio de compra se actualiza mediante las entradas, no desde productos';
  }

  if (typeof body.codigo !== 'string' || !body.codigo.trim()) {
    return 'El código del producto es obligatorio';
  }

  const codigo = body.codigo.trim();

  if (codigo.length > 50) {
    return 'El código no puede superar los 50 caracteres';
  }

  if (typeof body.nombre !== 'string' || !body.nombre.trim()) {
    return 'El nombre del producto es obligatorio';
  }

  const nombre = body.nombre.trim();

  if (nombre.length > 150) {
    return 'El nombre no puede superar los 150 caracteres';
  }

  let descripcion = null;

  if (body.descripcion !== undefined && body.descripcion !== null) {
    if (typeof body.descripcion !== 'string') {
      return 'La descripción debe ser texto';
    }

    if (body.descripcion.length > 1000) {
      return 'La descripción no puede superar los 1000 caracteres';
    }

    descripcion = body.descripcion.trim() || null;
  }

  const categoriaId = Number(body.categoria_id);

  if (
    !Number.isSafeInteger(categoriaId) ||
    categoriaId <= 0 ||
    categoriaId > MAX_STOCK
  ) {
    return 'La categoría es obligatoria y debe ser un ID válido';
  }

  const ventaRes = parsearDecimalDosDecimales(
    body.precio_venta,
    { permitirCero: false }
  );

  if (ventaRes.error) {
    return `Precio de venta inválido: ${ventaRes.error}`;
  }

  const minRaw = body.stock_minimo === undefined
    ? 5
    : body.stock_minimo;

  const stockMinimo = Number(minRaw);

  if (
    !Number.isSafeInteger(stockMinimo) ||
    stockMinimo < 0 ||
    stockMinimo > MAX_STOCK
  ) {
    return 'El stock mínimo debe ser un entero válido mayor o igual a 0';
  }

  let estado;

  if (body.estado !== undefined) {
    if (
      typeof body.estado !== 'string' ||
      !['activo', 'inactivo'].includes(body.estado)
    ) {
      return "El estado debe ser 'activo' o 'inactivo'";
    }

    estado = body.estado;
  }

  return {
    ok: true,
    value: {
      codigo,
      nombre,
      descripcion,
      categoria_id: categoriaId,
      precio_venta: ventaRes.value,
      stock_minimo: stockMinimo,
      estado
    }
  };
}

router.use(verificarToken);

// Productos con stock bajo
// Debe estar antes de /:id.
router.get('/stock-bajo', async (req, res, next) => {
  try {
    const productos = await ProductoModel.findLowStock();

    res.json({
      ok: true,
      count: productos.length,
      data: productos
    });
  } catch (error) {
    next(error);
  }
});

// Listar productos
router.get('/', async (req, res, next) => {
  try {
    const q = typeof req.query.q === 'string'
      ? req.query.q
      : '';

    const incluirInactivos =
      req.query.incluirInactivos === 'true';

    let categoriaId = null;

    if (req.query.categoria_id !== undefined) {
      categoriaId = Number(req.query.categoria_id);

      if (
        !Number.isSafeInteger(categoriaId) ||
        categoriaId <= 0 ||
        categoriaId > MAX_STOCK
      ) {
        return res.status(400).json({
          ok: false,
          message: 'categoria_id inválido'
        });
      }
    }

    const productos = await ProductoModel.findAll({
      q,
      categoriaId,
      incluirInactivos
    });

    res.json({
      ok: true,
      data: productos
    });
  } catch (error) {
    next(error);
  }
});

// Buscar producto por ID
router.get('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    if (
      !Number.isSafeInteger(id) ||
      id <= 0 ||
      id > MAX_STOCK
    ) {
      return res.status(400).json({
        ok: false,
        message: 'ID de producto inválido'
      });
    }

    const producto = await ProductoModel.findById(id);

    if (!producto) {
      return res.status(404).json({
        ok: false,
        message: 'Producto no encontrado'
      });
    }

    res.json({
      ok: true,
      data: producto
    });
  } catch (error) {
    next(error);
  }
});

// Crear producto: solo administrador
router.post('/', verificarRol(1), async (req, res, next) => {
  try {
    const validacion = validarProductoBody(req.body);

    if (typeof validacion === 'string') {
      return res.status(400).json({
        ok: false,
        message: validacion
      });
    }

    const resultado = await ProductoModel.create(
      validacion.value
    );

    if (resultado.status === 'invalid_category') {
      return res.status(400).json({
        ok: false,
        message: 'La categoría no existe o no está activa'
      });
    }

    res.status(201).json({
      ok: true,
      message: 'Producto creado correctamente',
      data: resultado.data
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        ok: false,
        message: 'Ya existe un producto con ese código'
      });
    }

    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({
        ok: false,
        message: 'La categoría indicada no existe'
      });
    }

    next(error);
  }
});

// Actualizar producto: solo administrador
router.put('/:id', verificarRol(1), async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    if (
      !Number.isSafeInteger(id) ||
      id <= 0 ||
      id > MAX_STOCK
    ) {
      return res.status(400).json({
        ok: false,
        message: 'ID de producto inválido'
      });
    }

    const validacion = validarProductoBody(req.body);

    if (typeof validacion === 'string') {
      return res.status(400).json({
        ok: false,
        message: validacion
      });
    }

    const resultado = await ProductoModel.update(
      id,
      validacion.value
    );

    if (resultado.status === 'not_found') {
      return res.status(404).json({
        ok: false,
        message: 'Producto no encontrado'
      });
    }

    if (resultado.status === 'invalid_category') {
      return res.status(400).json({
        ok: false,
        message: 'La categoría no existe o no está activa'
      });
    }

    res.json({
      ok: true,
      message: 'Producto actualizado correctamente',
      data: resultado.data
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        ok: false,
        message: 'Ya existe un producto con ese código'
      });
    }

    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({
        ok: false,
        message: 'La categoría indicada no existe'
      });
    }

    next(error);
  }
});

// Desactivar producto: solo administrador
router.delete('/:id', verificarRol(1), async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    if (
      !Number.isSafeInteger(id) ||
      id <= 0 ||
      id > MAX_STOCK
    ) {
      return res.status(400).json({
        ok: false,
        message: 'ID de producto inválido'
      });
    }

    const desactivado = await ProductoModel.deactivate(id);

    if (!desactivado) {
      return res.status(404).json({
        ok: false,
        message: 'Producto no encontrado'
      });
    }

    res.json({
      ok: true,
      message: 'Producto desactivado correctamente',
      data: desactivado
    });
  } catch (error) {
    next(error);
  }
});

export default router;
