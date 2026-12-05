import pool from '../config/db.js';

function consolidarDetalles(detalles) {
  const mapa = new Map();

  for (const item of detalles) {
    const productoId = item.producto_id;
    const cantidad = item.cantidad;
    const costoCents = item.costo_unitario_cents;

    if (!mapa.has(productoId)) {
      mapa.set(productoId, {
        producto_id: productoId,
        cantidad,
        costo_unitario_cents: costoCents
      });
    } else {
      const actual = mapa.get(productoId);
      actual.cantidad += cantidad;
      // Si se repite el mismo producto en una entrada, se conserva el último costo unitario validado
      actual.costo_unitario_cents = costoCents;
    }
  }

  return Array.from(mapa.values());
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

    const ids = entradas.map((e) => e.id);
    const [detalles] = await pool.query(
      `SELECT
        de.id, de.entrada_id, de.producto_id,
        p.codigo AS producto_codigo, p.nombre AS producto_nombre,
        de.cantidad, de.costo_unitario, de.subtotal
       FROM detalle_entradas de
       INNER JOIN productos p ON de.producto_id = p.id
       WHERE de.entrada_id IN (?)
       ORDER BY de.id ASC`,
      [ids]
    );

    const detallesPorEntrada = new Map();
    for (const det of detalles) {
      if (!detallesPorEntrada.has(det.entrada_id)) {
        detallesPorEntrada.set(det.entrada_id, []);
      }
      detallesPorEntrada.get(det.entrada_id).push(det);
    }

    return entradas.map((entrada) => {
      const items = detallesPorEntrada.get(entrada.id) || [];
      const totalCents = items.reduce(
        (acc, item) => acc + Math.round(Number(item.subtotal) * 100),
        0
      );
      return {
        ...entrada,
        detalles: items,
        total_entrada: Number((totalCents / 100).toFixed(2))
      };
    });
  },

  async findById(id) {
    const [rows] = await pool.query(
      `SELECT
        e.id, e.usuario_id, e.observacion, e.fecha,
        u.nombre AS usuario_nombre, u.apellido AS usuario_apellido
       FROM entradas e
       INNER JOIN usuarios u ON e.usuario_id = u.id
       WHERE e.id = ?`,
      [id]
    );
    if (!rows[0]) return null;

    const [detalles] = await pool.query(
      `SELECT
        de.id, de.entrada_id, de.producto_id,
        p.codigo AS producto_codigo, p.nombre AS producto_nombre,
        de.cantidad, de.costo_unitario, de.subtotal
       FROM detalle_entradas de
       INNER JOIN productos p ON de.producto_id = p.id
       WHERE de.entrada_id = ?
       ORDER BY de.id ASC`,
      [id]
    );

    const totalCents = detalles.reduce(
      (acc, item) => acc + Math.round(Number(item.subtotal) * 100),
      0
    );

    return {
      ...rows[0],
      detalles,
      total_entrada: Number((totalCents / 100).toFixed(2))
    };
  },

  async create({ usuario_id, observacion = null, detalles }) {
    const itemsConsolidados = consolidarDetalles(detalles);
    const connection = await pool.getConnection();
    let entradaId = null;

    try {
      await connection.beginTransaction();

      const [usuarios] = await connection.query(
        'SELECT id, estado FROM usuarios WHERE id = ?',
        [usuario_id]
      );
      if (usuarios.length === 0 || usuarios[0].estado !== 'activo') {
        const err = new Error('El usuario no existe o no está activo');
        err.status = 403;
        throw err;
      }

      const [entradaRes] = await connection.query(
        'INSERT INTO entradas (usuario_id, observacion) VALUES (?, ?)',
        [usuario_id, observacion]
      );
      entradaId = entradaRes.insertId;

      for (const item of itemsConsolidados) {
        const [productos] = await connection.query(
          `SELECT p.id, p.nombre, p.stock, p.estado, c.estado AS categoria_estado
           FROM productos p
           INNER JOIN categorias c ON p.categoria_id = c.id
           WHERE p.id = ? FOR UPDATE`,
          [item.producto_id]
        );

        if (productos.length === 0) {
          const err = new Error(`Producto con ID ${item.producto_id} no encontrado`);
          err.status = 404;
          throw err;
        }

        if (productos[0].estado !== 'activo' || productos[0].categoria_estado !== 'activo') {
          const err = new Error(
            `El producto "${productos[0].nombre}" o su categoría están inactivos`
          );
          err.status = 400;
          throw err;
        }

        const costoUnitario = Number((item.costo_unitario_cents / 100).toFixed(2));
        const subtotalCents = item.cantidad * item.costo_unitario_cents;
        const subtotal = Number((subtotalCents / 100).toFixed(2));

        await connection.query(
          `INSERT INTO detalle_entradas
            (entrada_id, producto_id, cantidad, costo_unitario, subtotal)
           VALUES (?, ?, ?, ?, ?)`,
          [entradaId, item.producto_id, item.cantidad, costoUnitario, subtotal]
        );

        const [updRes] = await connection.query(
          `UPDATE productos
           SET stock = stock + ?, precio_compra = ?
           WHERE id = ? AND estado = 'activo'`,
          [item.cantidad, costoUnitario, item.producto_id]
        );

        if (updRes.affectedRows === 0) {
          const err = new Error(`No se pudo actualizar el stock del producto ID ${item.producto_id}`);
          err.status = 409;
          throw err;
        }
      }

      await connection.commit();
    } catch (error) {
      try {
        await connection.rollback();
      } catch (_) {
        // Evitar ocultar el error original si el rollback falla
      }
      throw error;
    } finally {
      connection.release();
    }

    return this.findById(entradaId);
  }
};

export default EntradaModel;