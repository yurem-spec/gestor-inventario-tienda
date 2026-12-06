
import pool from '../config/db.js';

const MAX_CANTIDAD = 2147483647;
const MAX_COSTO_CENTS = 9999999999;
const MAX_SUBTOTAL_CENTS = 9999999999;

function crearError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function consolidarDetalles(detalles) {
  if (!Array.isArray(detalles) || detalles.length === 0) {
    throw crearError('La entrada debe contener al menos un producto');
  }

  const mapa = new Map();

  for (const item of detalles) {
    const productoId = Number(item.producto_id);
    const cantidad = Number(item.cantidad);
    const costoCents = Number(item.costo_unitario_cents);

    if (!Number.isSafeInteger(productoId) || productoId <= 0) {
      throw crearError('El ID del producto no es válido');
    }

    if (!Number.isSafeInteger(cantidad) || cantidad <= 0 || cantidad > MAX_CANTIDAD) {
      throw crearError('La cantidad debe ser un entero positivo válido');
    }

    if (
      !Number.isSafeInteger(costoCents) ||
      costoCents < 0 ||
      costoCents > MAX_COSTO_CENTS
    ) {
      throw crearError('El costo unitario no es válido');
    }

    if (!mapa.has(productoId)) {
      mapa.set(productoId, {
        producto_id: productoId,
        cantidad,
        costo_unitario_cents: costoCents
      });
      continue;
    }

    const actual = mapa.get(productoId);

    if (actual.costo_unitario_cents !== costoCents) {
      throw crearError(
        `El producto con ID ${productoId} aparece con costos diferentes. Regístrelo con un solo costo por entrada.`
      );
    }

    const nuevaCantidad = actual.cantidad + cantidad;

    if (!Number.isSafeInteger(nuevaCantidad) || nuevaCantidad > MAX_CANTIDAD) {
      throw crearError('La cantidad total del producto supera el límite permitido');
    }

    actual.cantidad = nuevaCantidad;
  }

  const items = Array.from(mapa.values());

  for (const item of items) {
    const subtotalCents = item.cantidad * item.costo_unitario_cents;

    if (
      !Number.isSafeInteger(subtotalCents) ||
      subtotalCents > MAX_SUBTOTAL_CENTS
    ) {
      throw crearError(
        `El subtotal del producto con ID ${item.producto_id} supera el límite permitido`
      );
    }
  }

  return items;
}

function calcularTotal(detalles) {
  const totalCents = detalles.reduce(
    (total, item) => total + Math.round(Number(item.subtotal) * 100),
    0
  );

  return Number((totalCents / 100).toFixed(2));
}

const EntradaModel = {
  async findAll() {
    const [entradas] = await pool.query(
      `SELECT
        e.id, e.usuario_id, e.observacion, e.fecha,
        u.nombre AS usuario_nombre, u.apellido AS usuario_apellido
       FROM entradas e
       INNER JOIN usuarios u ON e.usuario_id = u.id
       ORDER BY e.fecha DESC, e.id DESC`
    );

    if (entradas.length === 0) return [];

    const ids = entradas.map((entrada) => entrada.id);

    const [detalles] = await pool.query(
      `SELECT
        de.id, de.entrada_id, de.producto_id,
        p.codigo AS producto_codigo,
        p.nombre AS producto_nombre,
        de.cantidad, de.costo_unitario, de.subtotal
       FROM detalle_entradas de
       INNER JOIN productos p ON de.producto_id = p.id
       WHERE de.entrada_id IN (?)
       ORDER BY de.id ASC`,
      [ids]
    );

    const detallesPorEntrada = new Map();

    for (const detalle of detalles) {
      if (!detallesPorEntrada.has(detalle.entrada_id)) {
        detallesPorEntrada.set(detalle.entrada_id, []);
      }

      detallesPorEntrada.get(detalle.entrada_id).push(detalle);
    }

    return entradas.map((entrada) => {
      const items = detallesPorEntrada.get(entrada.id) || [];

      return {
        ...entrada,
        detalles: items,
        total_entrada: calcularTotal(items)
      };
    });
  },

  async findById(id) {
    const [entradas] = await pool.query(
      `SELECT
        e.id, e.usuario_id, e.observacion, e.fecha,
        u.nombre AS usuario_nombre,
        u.apellido AS usuario_apellido
       FROM entradas e
       INNER JOIN usuarios u ON e.usuario_id = u.id
       WHERE e.id = ?`,
      [id]
    );

    if (!entradas[0]) return null;

    const [detalles] = await pool.query(
      `SELECT
        de.id, de.entrada_id, de.producto_id,
        p.codigo AS producto_codigo,
        p.nombre AS producto_nombre,
        de.cantidad, de.costo_unitario, de.subtotal
       FROM detalle_entradas de
       INNER JOIN productos p ON de.producto_id = p.id
       WHERE de.entrada_id = ?
       ORDER BY de.id ASC`,
      [id]
    );

    return {
      ...entradas[0],
      detalles,
      total_entrada: calcularTotal(detalles)
    };
  },

  async create({ usuario_id, observacion = null, detalles }) {
    const usuarioId = Number(usuario_id);
    const itemsConsolidados = consolidarDetalles(detalles);

    if (!Number.isSafeInteger(usuarioId) || usuarioId <= 0) {
      throw crearError('El usuario responsable no es válido');
    }

    if (
      observacion !== null &&
      (typeof observacion !== 'string' || observacion.length > 500)
    ) {
      throw crearError('La observación no puede superar los 500 caracteres');
    }

    const connection = await pool.getConnection();
    let entradaId;

    try {
      await connection.beginTransaction();

      const [usuarios] = await connection.query(
        `SELECT id, estado
         FROM usuarios
         WHERE id = ?
         FOR UPDATE`,
        [usuarioId]
      );

      if (usuarios.length === 0 || usuarios[0].estado !== 'activo') {
        throw crearError('El usuario no existe o no está activo', 403);
      }

      const [entradaRes] = await connection.query(
        `INSERT INTO entradas (usuario_id, observacion)
         VALUES (?, ?)`,
        [usuarioId, observacion]
      );

      entradaId = entradaRes.insertId;

      for (const item of itemsConsolidados) {
        const [productos] = await connection.query(
          `SELECT
            p.id, p.nombre, p.stock, p.estado,
            c.estado AS categoria_estado
           FROM productos p
           INNER JOIN categorias c ON p.categoria_id = c.id
           WHERE p.id = ?
           FOR UPDATE`,
          [item.producto_id]
        );

        if (productos.length === 0) {
          throw crearError(
            `Producto con ID ${item.producto_id} no encontrado`,
            404
          );
        }

        const producto = productos[0];

        if (
          producto.estado !== 'activo' ||
          producto.categoria_estado !== 'activo'
        ) {
          throw crearError(
            `El producto "${producto.nombre}" o su categoría están inactivos`
          );
        }

        const nuevoStock = Number(producto.stock) + item.cantidad;

        if (
          !Number.isSafeInteger(nuevoStock) ||
          nuevoStock > MAX_CANTIDAD
        ) {
          throw crearError(
            `El stock del producto "${producto.nombre}" superaría el límite permitido`
          );
        }

        const costoUnitario = Number(
          (item.costo_unitario_cents / 100).toFixed(2)
        );

        const subtotalCents =
          item.cantidad * item.costo_unitario_cents;

        const subtotal = Number((subtotalCents / 100).toFixed(2));

        await connection.query(
          `INSERT INTO detalle_entradas
            (entrada_id, producto_id, cantidad, costo_unitario, subtotal)
           VALUES (?, ?, ?, ?, ?)`,
          [
            entradaId,
            item.producto_id,
            item.cantidad,
            costoUnitario,
            subtotal
          ]
        );

        const [actualizacion] = await connection.query(
          `UPDATE productos
           SET stock = stock + ?, precio_compra = ?
           WHERE id = ? AND estado = 'activo'`,
          [item.cantidad, costoUnitario, item.producto_id]
        );

        if (actualizacion.affectedRows !== 1) {
          throw crearError(
            `No se pudo actualizar el stock del producto "${producto.nombre}"`,
            409
          );
        }
      }

      await connection.commit();
    } catch (error) {
      try {
        await connection.rollback();
      } catch {
        // Se conserva el error original.
      }

      throw error;
    } finally {
      connection.release();
    }

    return this.findById(entradaId);
  }
};

export default EntradaModel;
