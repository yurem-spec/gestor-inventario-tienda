
import pool from '../config/db.js';

const CategoriaModel = {
  async findAll({ incluirInactivas = false, q = '' } = {}) {
    let sql = `
      SELECT id, nombre, descripcion, estado, creado_en
      FROM categorias
      WHERE 1 = 1
    `;

    const params = [];

    if (!incluirInactivas) {
      sql += " AND estado = 'activo'";
    }

    if (typeof q === 'string' && q.trim()) {
      sql += ' AND nombre LIKE ?';
      params.push(`%${q.trim()}%`);
    }

    sql += incluirInactivas
      ? ' ORDER BY id DESC'
      : ' ORDER BY nombre ASC';

    const [rows] = await pool.query(sql, params);

    return rows;
  },

  async findById(id) {
    const [rows] = await pool.query(
      `SELECT id, nombre, descripcion, estado, creado_en
       FROM categorias
       WHERE id = ?`,
      [id]
    );

    return rows[0] || null;
  },

  async create({ nombre, descripcion = null }) {
    const [result] = await pool.query(
      `INSERT INTO categorias
        (nombre, descripcion, estado)
       VALUES (?, ?, 'activo')`,
      [nombre, descripcion]
    );

    return this.findById(result.insertId);
  },

  async update(id, { nombre, descripcion = null, estado }) {
    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();

      const [actuales] = await connection.query(
        `SELECT id, estado
         FROM categorias
         WHERE id = ?
         FOR UPDATE`,
        [id]
      );

      if (actuales.length === 0) {
        await connection.rollback();
        return { status: 'not_found' };
      }

      const nuevoEstado = estado || actuales[0].estado;

      if (nuevoEstado === 'inactivo') {
        const [activos] = await connection.query(
          `SELECT COUNT(*) AS total
           FROM productos
           WHERE categoria_id = ?
             AND estado = 'activo'`,
          [id]
        );

        if (Number(activos[0].total) > 0) {
          await connection.rollback();
          return { status: 'has_active_products' };
        }
      }

      await connection.query(
        `UPDATE categorias
         SET nombre = ?,
             descripcion = ?,
             estado = ?
         WHERE id = ?`,
        [nombre, descripcion, nuevoEstado, id]
      );

      const [updatedRows] = await connection.query(
        `SELECT id, nombre, descripcion, estado, creado_en
         FROM categorias
         WHERE id = ?`,
        [id]
      );

      await connection.commit();

      return {
        status: 'ok',
        data: updatedRows[0]
      };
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

      const [actuales] = await connection.query(
        `SELECT id, estado
         FROM categorias
         WHERE id = ?
         FOR UPDATE`,
        [id]
      );

      if (actuales.length === 0) {
        await connection.rollback();
        return { status: 'not_found' };
      }

      const [activos] = await connection.query(
        `SELECT COUNT(*) AS total
         FROM productos
         WHERE categoria_id = ?
           AND estado = 'activo'`,
        [id]
      );

      if (Number(activos[0].total) > 0) {
        await connection.rollback();
        return { status: 'has_active_products' };
      }

      if (actuales[0].estado !== 'inactivo') {
        await connection.query(
          `UPDATE categorias
           SET estado = 'inactivo'
           WHERE id = ?`,
          [id]
        );
      }

      const [updatedRows] = await connection.query(
        `SELECT id, nombre, descripcion, estado, creado_en
         FROM categorias
         WHERE id = ?`,
        [id]
      );

      await connection.commit();

      return {
        status: 'ok',
        data: updatedRows[0]
      };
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

export default CategoriaModel;
