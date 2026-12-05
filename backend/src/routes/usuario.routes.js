
import express from 'express';
import bcrypt from 'bcryptjs';
import verificarToken from '../middleware/auth.middleware.js';
import verificarRol from '../middleware/role.middleware.js';

import {
    listarUsuarios,
    buscarUsuarioPorId,
    registrarUsuario,
    actualizarUsuario,
    desactivarUsuario,
    reactivarUsuario,
    buscarUsuarioPorEmail,
    buscarRolPorId
} from '../models/usuario.model.js';

const router = express.Router();

// Proteger todas las rutas de usuarios: solo Administrador
router.use(verificarToken, verificarRol(1));

// Validar ID
const validarId = (id) => {
    return /^\d+$/.test(id) && Number.isSafeInteger(Number(id)) && Number(id) > 0;
};

// Validar correo electrónico
const validarCorreo = (email) => {
    const formatoCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return formatoCorreo.test(email) && email.length <= 150;
};

// GET: Listar usuarios
router.get('/', async (req, res) => {
    try {
        const usuarios = await listarUsuarios();

        return res.json(usuarios);

    } catch (error) {
        console.error('Error al listar usuarios:', error.message);

        return res.status(500).json({
            mensaje: 'Error interno al listar usuarios'
        });
    }
});

// GET: Buscar usuario por ID
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        if (!validarId(id)) {
            return res.status(400).json({
                mensaje: 'ID inválido'
            });
        }

        const resultado = await buscarUsuarioPorId(id);

        if (!resultado) {
            return res.status(404).json({
                mensaje: 'Usuario no encontrado'
            });
        }

        return res.json(resultado);

    } catch (error) {
        console.error('Error al buscar usuario:', error.message);

        return res.status(500).json({
            mensaje: 'Error interno al buscar usuario'
        });
    }
});

// POST: Registrar usuario
router.post('/', async (req, res) => {
    try {
        if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
            return res.status(400).json({
                mensaje: 'El cuerpo de la solicitud no es válido'
            });
        }

        const { nombre, apellido, email, password, rol_id } = req.body;

        // Validar campos obligatorios
        if (
            nombre === undefined ||
            apellido === undefined ||
            email === undefined ||
            password === undefined ||
            rol_id === undefined
        ) {
            return res.status(400).json({
                mensaje: 'Todos los campos son obligatorios'
            });
        }

        // Validar tipos de datos
        if (
            typeof nombre !== 'string' ||
            typeof apellido !== 'string' ||
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            !Number.isInteger(rol_id) ||
            rol_id <= 0
        ) {
            return res.status(400).json({
                mensaje: 'Los datos enviados no tienen un formato válido'
            });
        }

        // Limpiar espacios
        const nombreLimpio = nombre.trim();
        const apellidoLimpio = apellido.trim();
        const emailLimpio = email.trim().toLowerCase();

        // Validar longitudes
        if (
            nombreLimpio.length < 2 || nombreLimpio.length > 100 ||
            apellidoLimpio.length < 2 || apellidoLimpio.length > 100
        ) {
            return res.status(400).json({
                mensaje: 'El nombre y apellido deben tener entre 2 y 100 caracteres'
            });
        }

        // Validar correo
        if (!validarCorreo(emailLimpio)) {
            return res.status(400).json({
                mensaje: 'El correo electrónico no es válido'
            });
        }

        // Validar contraseña
        if (password.length < 8 || password.length > 72) {
            return res.status(400).json({
                mensaje: 'La contraseña debe tener entre 8 y 72 caracteres'
            });
        }

        // Validar rol
        const rol = await buscarRolPorId(rol_id);

        if (!rol) {
            return res.status(400).json({
                mensaje: 'El rol seleccionado no existe'
            });
        }

        // Verificar correo duplicado
        const correo = await buscarUsuarioPorEmail(emailLimpio);

        if (correo) {
            return res.status(409).json({
                mensaje: 'El correo electrónico ya está registrado'
            });
        }

        // Encriptar contraseña
        const passwordHash = await bcrypt.hash(password, 10);

        // Registrar usuario
        const id = await registrarUsuario({
            nombre: nombreLimpio,
            apellido: apellidoLimpio,
            email: emailLimpio,
            password: passwordHash,
            rol_id: rol.id
        });

        return res.status(201).json({
            mensaje: 'Usuario registrado correctamente',
            id
        });

    } catch (error) {
        console.error('Error al registrar usuario:', error.message);

        return res.status(500).json({
            mensaje: 'Error interno al registrar usuario'
        });
    }
});

// PUT: Actualizar usuario
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        // Validar ID
        if (!validarId(id)) {
            return res.status(400).json({
                mensaje: 'ID inválido'
            });
        }

        // Validar cuerpo de la solicitud
        if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
            return res.status(400).json({
                mensaje: 'El cuerpo de la solicitud no es válido'
            });
        }

        const { nombre, apellido, email, rol_id } = req.body;

        // Validar campos obligatorios
        if (
            nombre === undefined ||
            apellido === undefined ||
            email === undefined ||
            rol_id === undefined
        ) {
            return res.status(400).json({
                mensaje: 'Todos los campos son obligatorios'
            });
        }

        // Validar tipos de datos
        if (
            typeof nombre !== 'string' ||
            typeof apellido !== 'string' ||
            typeof email !== 'string' ||
            !Number.isInteger(rol_id) ||
            rol_id <= 0
        ) {
            return res.status(400).json({
                mensaje: 'Los datos enviados no tienen un formato válido'
            });
        }

        // Limpiar espacios
        const nombreLimpio = nombre.trim();
        const apellidoLimpio = apellido.trim();
        const emailLimpio = email.trim().toLowerCase();

        // Validar longitudes
        if (
            nombreLimpio.length < 2 || nombreLimpio.length > 100 ||
            apellidoLimpio.length < 2 || apellidoLimpio.length > 100
        ) {
            return res.status(400).json({
                mensaje: 'El nombre y apellido deben tener entre 2 y 100 caracteres'
            });
        }

        // Validar correo
        if (!validarCorreo(emailLimpio)) {
            return res.status(400).json({
                mensaje: 'El correo electrónico no es válido'
            });
        }

        // Comprobar que el usuario exista y esté activo
        const usuario = await buscarUsuarioPorId(id);

        if (!usuario || usuario.estado !== 'activo') {
            return res.status(404).json({
                mensaje: 'Usuario no encontrado o inactivo'
            });
        }

        // Verificar correo duplicado
        const correo = await buscarUsuarioPorEmail(emailLimpio);

        if (correo && Number(correo.id) !== Number(id)) {
            return res.status(409).json({
                mensaje: 'El correo electrónico ya pertenece a otro usuario'
            });
        }

        // Validar rol
        const rol = await buscarRolPorId(rol_id);

        if (!rol) {
            return res.status(400).json({
                mensaje: 'El rol seleccionado no existe'
            });
        }

        // Actualizar usuario
        const resultado = await actualizarUsuario(id, {
            nombre: nombreLimpio,
            apellido: apellidoLimpio,
            email: emailLimpio,
            rol_id: rol.id
        });

        if (!resultado) {
            return res.status(404).json({
                mensaje: 'No se pudo actualizar el usuario'
            });
        }

        return res.json({
            mensaje: 'Usuario actualizado correctamente'
        });

    } catch (error) {
        console.error('Error al actualizar usuario:', error.message);

        return res.status(500).json({
            mensaje: 'Error interno al actualizar usuario'
        });
    }
});

// PATCH: Desactivar usuario
router.patch('/:id/desactivar', async (req, res) => {
    try {
        const { id } = req.params;

        // Validar ID
        if (!validarId(id)) {
            return res.status(400).json({
                mensaje: 'ID inválido'
            });
        }

        // Evitar que el administrador desactive su propia cuenta
        if (Number(id) === Number(req.usuario.id)) {
            return res.status(409).json({
                mensaje: 'No puedes desactivar tu propia cuenta'
            });
        }

        // Desactivar usuario
        const resultado = await desactivarUsuario(id);

        if (!resultado) {
            return res.status(404).json({
                mensaje: 'Usuario no encontrado o ya está inactivo'
            });
        }

        return res.json({
            mensaje: 'Usuario desactivado correctamente'
        });

    } catch (error) {
        console.error('Error al desactivar usuario:', error.message);

        return res.status(500).json({
            mensaje: 'Error interno al desactivar usuario'
        });
    }
});

// PATCH: Reactivar usuario
router.patch('/:id/activar', async (req, res) => {
    try {
        const { id } = req.params;

        // Validar ID
        if (!validarId(id)) {
            return res.status(400).json({
                mensaje: 'El ID del usuario no es válido'
            });
        }

        // Buscar usuario
        const usuario = await buscarUsuarioPorId(id);

        if (!usuario) {
            return res.status(404).json({
                mensaje: 'El usuario no existe'
            });
        }

        // Verificar si ya está activo
        if (usuario.estado === 'activo') {
            return res.status(409).json({
                mensaje: 'El usuario ya se encuentra activo'
            });
        }

        // Reactivar usuario
        const resultado = await reactivarUsuario(id);

        if (resultado === 0) {
            return res.status(409).json({
                mensaje: 'No se pudo reactivar el usuario'
            });
        }

        return res.status(200).json({
            mensaje: 'Usuario reactivado correctamente'
        });

    } catch (error) {
        console.error('Error al reactivar usuario:', error.message);

        return res.status(500).json({
            mensaje: 'Error interno al reactivar el usuario'
        });
    }
});

export default router;
