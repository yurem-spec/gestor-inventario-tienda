
import jwt from 'jsonwebtoken';

// Middleware: verificar token JWT
const verificarToken = (req, res, next) => {
    try {
        // Obtener token del encabezado
        const authorization = req.headers.authorization;

        if (!authorization || !authorization.startsWith('Bearer ')) {
            return res.status(401).json({
                mensaje: 'Token de acceso requerido'
            });
        }

        const token = authorization.split(' ')[1];

        // Verificar token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Guardar datos del usuario autenticado
        req.usuario = decoded;

        next();

    } catch (error) {
        return res.status(401).json({
            mensaje: 'Token inválido o expirado'
        });
    }
};

export default verificarToken;
