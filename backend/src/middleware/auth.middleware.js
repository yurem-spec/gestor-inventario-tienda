
import jwt from 'jsonwebtoken';
import { buscarUsuarioPorId } from '../models/usuario.model.js';

// Middleware: verificar token JWT
const verificarToken = async (req, res, next) => {

    // Verificar configuración JWT
    if (!process.env.JWT_SECRET) {
        console.error('JWT_SECRET no está configurado');

        return res.status(500).json({
            mensaje: 'Error interno de autenticación'
        });
    }

    // Obtener token del encabezado
    const authorization = req.headers.authorization;

    if (!authorization || !authorization.startsWith('Bearer ')) {
        return res.status(401).json({
            mensaje: 'Token de acceso requerido'
        });
    }

    const token = authorization.split(' ')[1];

    if (!token) {
        return res.status(401).json({
            mensaje: 'Token de acceso requerido'
        });
    }

    // Verificar token
    let decoded;

    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);

    } catch (error) {
        return res.status(401).json({
            mensaje: 'Token inválido o expirado'
        });
    }

    // Validar identificador del usuario
    if (
        !decoded ||
        !Number.isSafeInteger(decoded.id) ||
        decoded.id <= 0
    ) {
        return res.status(401).json({
            mensaje: 'Token inválido'
        });
    }

    try {
        // Buscar usuario actualizado en la base de datos
        const usuario = await buscarUsuarioPorId(decoded.id);

        // Verificar que el usuario exista
        if (!usuario) {
            return res.status(401).json({
                mensaje: 'El usuario no existe'
            });
        }

        // Verificar que el usuario siga activo
        if (usuario.estado !== 'activo') {
            return res.status(403).json({
                mensaje: 'Tu cuenta se encuentra inactiva'
            });
        }

        // Guardar información actualizada del usuario
        req.usuario = {
            id: usuario.id,
            email: usuario.email,
            rol_id: usuario.rol_id,
            rol: usuario.rol
        };

        return next();

    } catch (error) {
        console.error('Error al verificar el usuario:', error.message);

        return res.status(500).json({
            mensaje: 'Error interno al verificar la autenticación'
        });
    }
};

// Permitir importación nombrada y por defecto
export { verificarToken };
export default verificarToken;
