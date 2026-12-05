import pool from '../config/db.js';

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

    return entradas.map((entrada) => ({
      ...entrada,
      detalles: detallesPorEntrada.get(entrada.id) || [],
      total_entrada: (detallesPorEntrada.get(entrada.id) || []).reduce(
        (acc, item) => acc + Number(item.subtotal),
        0
      )
    }));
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

    return {
      ...rows[0],
      detalles,
      total_entrada: detalles.reduce((acc, item) => acc + Number(item.subtotal), 0)
    };
  },

  async create({ usuario_id, observacion = null, detalles }) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [usuarios] = await connection.query(
        'SELECT id FROM usuarios WHERE id = ?',
        [usuario_id]
      );
      if (usuarios.length === 0) {
        const err = new Error('El usuario que registra la entrada no existe');
        err.status = 400;
        throw err;
      }

      const [entradaRes] = await connection.query(
        'INSERT INTO entradas (usuario_id, observacion) VALUES (?, ?)',
        [usuario_id, observacion]
      );
      const entradaId = entradaRes.insertId;

      for (const item of detalles) {
        const productoId = Number(item.producto_id);
        const cantidad = Number(item.cantidad);
        const costoUnitario = Number(item.costo_unitario);

        const [productos] = await connection.query(
          'SELECT id, nombre, stock FROM productos WHERE id = ? FOR UPDATE',
          [productoId]
        );
        if (productos.length === 0) {
          const err = new Error(`Producto con ID ${productoId} no encontrado`);
          err.status = 404;
          throw err;
        }

        const subtotal = Number((cantidad * costoUnitario).toFixed(2));

        await connection.query(
          `INSERT INTO detalle_entradas
            (entrada_id, producto_id, cantidad, costo_unitario, subtotal)
           VALUES (?, ?, ?, ?, ?)`,
          [entradaId, productoId, cantidad, costoUnitario, subtotal]
        );

        await connection.query(
          `UPDATE productos
           SET stock = stock + ?, precio_compra = ?
           WHERE id = ?`,
          [cantidad, costoUnitario, productoId]
        );
      }

      await connection.commit();
      return this.findById(entradaId);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
};

export default EntradaModel;