import pool from '../config/db.js';

const ProductoModel = {
  async findAll({ q, categoriaId } = {}) {
    let sql = `
      SELECT
        p.id, p.codigo, p.nombre, p.descripcion, p.categoria_id,
        c.nombre AS categoria_nombre,
        p.precio_compra, p.precio_venta, p.stock, p.stock_minimo,
        p.estado, p.creado_en, p.actualizado_en,
        (p.stock <= p.stock_minimo) AS stock_bajo
      FROM productos p
      INNER JOIN categorias c ON p.categoria_id = c.id
      WHERE 1=1
    `;
    const params = [];

    if (q) {
      sql += ' AND (p.nombre LIKE ? OR p.codigo LIKE ?)';
      params.push(`%${q}%`, `%${q}%`);
    }

    if (categoriaId) {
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
        (p.stock <= p.stock_minimo) AS stock_bajo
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
       WHERE p.estado = 'activo' AND p.stock <= p.stock_minimo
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
      precio_compra = 0,
      precio_venta,
      stock = 0,
      stock_minimo = 5,
      estado = 'activo'
    } = data;

    const [result] = await pool.query(
      `INSERT INTO productos
        (codigo, nombre, descripcion, categoria_id, precio_compra, precio_venta, stock, stock_minimo, estado)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        codigo.trim(),
        nombre.trim(),
        descripcion,
        categoria_id,
        precio_compra,
        precio_venta,
        stock,
        stock_minimo,
        estado
      ]
    );
    return this.findById(result.insertId);
  },

  async update(id, data) {
    const {
      codigo,
      nombre,
      descripcion = null,
      categoria_id,
      precio_compra,
      precio_venta,
      stock,
      stock_minimo,
      estado = 'activo'
    } = data;

    const [result] = await pool.query(
      `UPDATE productos
       SET codigo = ?, nombre = ?, descripcion = ?, categoria_id = ?,
           precio_compra = ?, precio_venta = ?, stock = ?, stock_minimo = ?, estado = ?
       WHERE id = ?`,
      [
        codigo.trim(),
        nombre.trim(),
        descripcion,
        categoria_id,
        precio_compra,
        precio_venta,
        stock,
        stock_minimo,
        estado,
        id
      ]
    );
    if (result.affectedRows === 0) return null;
    return this.findById(id);
  },

  async remove(id) {
    const [result] = await pool.query('DELETE FROM productos WHERE id = ?', [id]);
    return result.affectedRows > 0;
  }
};

export default ProductoModel;