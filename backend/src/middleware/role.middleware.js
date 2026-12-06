
const verificarRol = (...rolesPermitidos) => {
    return (req, res, next) => {
        try {
            if (!req.usuario) {
                return res.status(401).json({
                    mensaje: 'Usuario no autenticado'
                });
            }

            if (!rolesPermitidos.includes(req.usuario.rol_id)) {
                return res.status(403).json({
                    mensaje: 'No tienes permisos para realizar esta accion'
                });
            }

            next();

        } catch (error) {
            return res.status(500).json({
                mensaje: 'Error al verificar los permisos'
            });
        }
    };
};

// Permite importar como exportación nombrada o por defecto
export { verificarRol };
export default verificarRol;
