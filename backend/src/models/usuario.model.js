
import db from '../config/db.js';

// Listar usuarios
export const listarUsuarios = async () => {
    const [rows] = await db.query(`
        SELECT
            u.id,
            u.nombre,
            u.apellido,
            u.email,
            u.rol_id,
            r.nombre AS rol,
            u.estado,
            u.creado_en
        FROM usuarios u
        INNER JOIN roles r ON u.rol_id = r.id
        ORDER BY u.id DESC
    `);

    return rows;
};

// Buscar usuario por ID
export const buscarUsuarioPorId = async (id) => {
    const [rows] = await db.query(`
        SELECT
            u.id,
            u.nombre,
            u.apellido,
            u.email,
            u.rol_id,
            r.nombre AS rol,
            u.estado,
            u.creado_en
        FROM usuarios u
        INNER JOIN roles r ON u.rol_id = r.id
        WHERE u.id = ?
    `, [id]);

    return rows[0];
};

// Registrar usuario
export const registrarUsuario = async (usuario) => {
    const { nombre, apellido, email, password, rol_id } = usuario;

    const [resultado] = await db.query(`
        INSERT INTO usuarios
        (nombre, apellido, email, password, rol_id)
        VALUES (?, ?, ?, ?, ?)
    `, [nombre, apellido, email, password, rol_id]);

    return resultado.insertId;
};

// Actualizar usuario
export const actualizarUsuario = async (id, usuario) => {
    const { nombre, apellido, email, rol_id } = usuario;

    const [resultado] = await db.query(`
        UPDATE usuarios
        SET nombre = ?,
            apellido = ?,
            email = ?,
            rol_id = ?
        WHERE id = ?
          AND estado = 'activo'
    `, [nombre, apellido, email, rol_id, id]);

    return resultado.affectedRows;
};


// Desactivar usuario
export const desactivarUsuario = async (id) => {
    const [resultado] = await db.query(`
        UPDATE usuarios
        SET estado = 'inactivo'
        WHERE id = ?
          AND estado = 'activo'
    `, [id]);

    return resultado.affectedRows;
};

// Buscar usuario por correo electrónico
export const buscarUsuarioPorEmail = async (email) => {
    const [rows] = await db.query(`
        SELECT
            u.id,
            u.nombre,
            u.apellido,
            u.email,
            u.password,
            u.rol_id,
            r.nombre AS rol,
            u.estado
        FROM usuarios u
        INNER JOIN roles r ON u.rol_id = r.id
        WHERE u.email = ?
        LIMIT 1
    `, [email]);

    return rows[0];
};

// Buscar rol por ID
export const buscarRolPorId = async (id) => {
    const [rows] = await db.query(`
        SELECT id, nombre
        FROM roles
        WHERE id = ?
    `, [id]);

    return rows[0];
};

// Reactivar usuario
export const reactivarUsuario = async (id) => {
    const [resultado] = await db.query(`
        UPDATE usuarios
        SET estado = 'activo'
        WHERE id = ?
          AND estado = 'inactivo'
    `, [id]);

    return resultado.affectedRows;
};