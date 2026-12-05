import pool from '../config/db.js';

const CategoriaModel = {
  async findAll() {
    const [rows] = await pool.query(
      'SELECT id, nombre, descripcion, estado, creado_en FROM categorias ORDER BY id DESC'
    );
    return rows;
  },

  async findById(id) {
    const [rows] = await pool.query(
      'SELECT id, nombre, descripcion, estado, creado_en FROM categorias WHERE id = ?',
      [id]
    );
    return rows[0] || null;
  },

  async searchByName(nombre) {
    const [rows] = await pool.query(
      'SELECT id, nombre, descripcion, estado, creado_en FROM categorias WHERE nombre LIKE ? ORDER BY nombre ASC',
      [`%${nombre}%`]
    );
    return rows;
  },

  async create({ nombre, descripcion = null, estado = 'activo' }) {
    const [result] = await pool.query(
      'INSERT INTO categorias (nombre, descripcion, estado) VALUES (?, ?, ?)',
      [nombre.trim(), descripcion, estado]
    );
    return this.findById(result.insertId);
  },

  async update(id, { nombre, descripcion, estado }) {
    const [result] = await pool.query(
      `UPDATE categorias
       SET nombre = ?, descripcion = ?, estado = ?
       WHERE id = ?`,
      [nombre.trim(), descripcion ?? null, estado || 'activo', id]
    );
    if (result.affectedRows === 0) return null;
    return this.findById(id);
  },

  async remove(id) {
    const [result] = await pool.query('DELETE FROM categorias WHERE id = ?', [id]);
    return result.affectedRows > 0;
  }
};

export default CategoriaModel;