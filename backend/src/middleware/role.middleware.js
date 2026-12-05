
const verificarRol = (...rolesPermitidos) => {
    return (req, res, next) => {
        try {
            // Verificar que exista un usuario autenticado
            if (!req.usuario) {
                return res.status(401).json({
                    mensaje: 'Usuario no autenticado'
                });
            }

            // Verificar que el rol esté permitido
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

export default verificarRol;
