
import pool from '../config/db.js';

const ProductoModel = {
  async findAll({
    q = '',
    categoriaId = null,
    incluirInactivos = false
  } = {}) {
    let sql = `
      SELECT
        p.id, p.codigo, p.nombre, p.descripcion, p.categoria_id,
        c.nombre AS categoria_nombre,
        p.precio_compra, p.precio_venta, p.stock, p.stock_minimo,
        p.estado, p.creado_en, p.actualizado_en,
        (p.estado = 'activo' AND p.stock <= p.stock_minimo) AS stock_bajo
      FROM productos p
      INNER JOIN categorias c ON p.categoria_id = c.id
      WHERE 1 = 1
    `;

    const params = [];

    if (!incluirInactivos) {
      sql += " AND p.estado = 'activo'";
    }

    if (q && typeof q === 'string' && q.trim()) {
      sql += ' AND (p.nombre LIKE ? OR p.codigo LIKE ?)';
      const termino = `%${q.trim()}%`;
      params.push(termino, termino);
    }

    if (categoriaId !== null && categoriaId !== undefined && categoriaId !== '') {
      sql += ' AND p.categoria_id = ?';
      params.push(categoriaId);
    }

    sql += ' ORDER BY p.id DESC';

    const [rows] = await pool.query(sql, params);
    return rows;
  },

  async findById(id) {
    const [rows] = await pool.query(
      `SELECT
        p.id, p.codigo, p.nombre, p.descripcion, p.categoria_id,
        c.nombre AS categoria_nombre,
        p.precio_compra, p.precio_venta, p.stock, p.stock_minimo,
        p.estado, p.creado_en, p.actualizado_en,
        (p.estado = 'activo' AND p.stock <= p.stock_minimo) AS stock_bajo
       FROM productos p
       INNER JOIN categorias c ON p.categoria_id = c.id
       WHERE p.id = ?`,
      [id]
    );

    return rows[0] || null;
  },

  async findLowStock() {
    const [rows] = await pool.query(
      `SELECT
        p.id, p.codigo, p.nombre, p.descripcion, p.categoria_id,
        c.nombre AS categoria_nombre,
        p.precio_compra, p.precio_venta, p.stock, p.stock_minimo,
        p.estado
       FROM productos p
       INNER JOIN categorias c ON p.categoria_id = c.id
       WHERE p.estado = 'activo'
         AND c.estado = 'activo'
         AND p.stock <= p.stock_minimo
       ORDER BY p.stock ASC, p.nombre ASC`
    );

    return rows;
  },

  async create(data) {
    const {
      codigo,
      nombre,
      descripcion = null,
      categoria_id,
      precio_venta,
      stock_minimo
    } = data;

    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();

      // Bloquea la categoría para evitar crear productos
      // mientras otra operación intenta desactivarla.
      const [categorias] = await connection.query(
        `SELECT id, estado
         FROM categorias
         WHERE id = ?
         FOR UPDATE`,
        [categoria_id]
      );

      if (
        categorias.length === 0 ||
        categorias[0].estado !== 'activo'
      ) {
        await connection.rollback();
        return { status: 'invalid_category' };
      }

      const [result] = await connection.query(
        `INSERT INTO productos
          (
            codigo, nombre, descripcion, categoria_id,
            precio_compra, precio_venta, stock, stock_minimo, estado
          )
         VALUES (?, ?, ?, ?, 0, ?, 0, ?, 'activo')`,
        [
          codigo,
          nombre,
          descripcion,
          categoria_id,
          precio_venta,
          stock_minimo
        ]
      );

      await connection.commit();

      const creado = await this.findById(result.insertId);

      return { status: 'ok', data: creado };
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
  },

  async update(id, data) {
    const {
      codigo,
      nombre,
      descripcion = null,
      categoria_id,
      precio_venta,
      stock_minimo,
      estado
    } = data;

    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();

      const [actuales] = await connection.query(
        `SELECT id, estado
         FROM productos
         WHERE id = ?
         FOR UPDATE`,
        [id]
      );

      if (actuales.length === 0) {
        await connection.rollback();
        return { status: 'not_found' };
      }

      const [categorias] = await connection.query(
        `SELECT id, estado
         FROM categorias
         WHERE id = ?
         FOR UPDATE`,
        [categoria_id]
      );

      if (
        categorias.length === 0 ||
        categorias[0].estado !== 'activo'
      ) {
        await connection.rollback();
        return { status: 'invalid_category' };
      }

      const nuevoEstado = estado || actuales[0].estado;

      await connection.query(
        `UPDATE productos
         SET codigo = ?,
             nombre = ?,
             descripcion = ?,
             categoria_id = ?,
             precio_venta = ?,
             stock_minimo = ?,
             estado = ?
         WHERE id = ?`,
        [
          codigo,
          nombre,
          descripcion,
          categoria_id,
          precio_venta,
          stock_minimo,
          nuevoEstado,
          id
        ]
      );

      const [rows] = await connection.query(
        `SELECT
          p.id, p.codigo, p.nombre, p.descripcion, p.categoria_id,
          c.nombre AS categoria_nombre,
          p.precio_compra, p.precio_venta, p.stock, p.stock_minimo,
          p.estado, p.creado_en, p.actualizado_en,
          (p.estado = 'activo' AND p.stock <= p.stock_minimo) AS stock_bajo
         FROM productos p
         INNER JOIN categorias c ON p.categoria_id = c.id
         WHERE p.id = ?`,
        [id]
      );

      await connection.commit();

      return { status: 'ok', data: rows[0] };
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
  },

  async deactivate(id) {
    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();

      const [productos] = await connection.query(
        `SELECT id, estado
         FROM productos
         WHERE id = ?
         FOR UPDATE`,
        [id]
      );

      if (productos.length === 0) {
        await connection.rollback();
        return null;
      }

      if (productos[0].estado !== 'inactivo') {
        await connection.query(
          `UPDATE productos
           SET estado = 'inactivo'
           WHERE id = ?`,
          [id]
        );
      }

      const [rows] = await connection.query(
        `SELECT
          p.id, p.codigo, p.nombre, p.descripcion, p.categoria_id,
          c.nombre AS categoria_nombre,
          p.precio_compra, p.precio_venta, p.stock, p.stock_minimo,
          p.estado, p.creado_en, p.actualizado_en,
          (p.estado = 'activo' AND p.stock <= p.stock_minimo) AS stock_bajo
         FROM productos p
         INNER JOIN categorias c ON p.categoria_id = c.id
         WHERE p.id = ?`,
        [id]
      );

      await connection.commit();

      return rows[0] || null;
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
  }
};

export default ProductoModel;
