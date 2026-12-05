
import db from '../config/db.js';

// Buscar usuario por correo para iniciar sesion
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
