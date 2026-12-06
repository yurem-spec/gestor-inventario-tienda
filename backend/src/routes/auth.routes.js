
import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

import { buscarUsuarioPorEmail } from '../models/auth.model.js';

const router = express.Router();

// POST: Iniciar sesión
router.post('/login', async (req, res) => {
    try {

        // Validar cuerpo de la solicitud
        if (
            !req.body ||
            typeof req.body !== 'object' ||
            Array.isArray(req.body)
        ) {
            return res.status(400).json({
                mensaje: 'El cuerpo de la solicitud no es válido'
            });
        }

        const { identificador, password } = req.body;

        // Validar campos obligatorios
        if (
            typeof identificador !== 'string' ||
            typeof password !== 'string' ||
            !identificador.trim() ||
            !password
        ) {
            return res.status(400).json({
                mensaje: 'El correo y la contraseña son obligatorios'
            });
        }

        // Limpiar correo
        const email = identificador.trim().toLowerCase();

        // Buscar usuario
        const usuario = await buscarUsuarioPorEmail(email);

        if (!usuario) {
            return res.status(401).json({
                mensaje: 'Credenciales incorrectas'
            });
        }

        // Verificar estado
        if (usuario.estado !== 'activo') {
            return res.status(403).json({
                mensaje: 'El usuario se encuentra inactivo'
            });
        }

        // Comparar contraseña
        const passwordValida = await bcrypt.compare(
            password,
            usuario.password
        );

        if (!passwordValida) {
            return res.status(401).json({
                mensaje: 'Credenciales incorrectas'
            });
        }

        // Verificar configuración de JWT
        if (!process.env.JWT_SECRET) {
            console.error('JWT_SECRET no está configurado');

            return res.status(500).json({
                mensaje: 'Error interno de autenticación'
            });
        }

        // Generar token JWT
        const token = jwt.sign(
            {
                id: usuario.id,
                email: usuario.email,
                rol_id: usuario.rol_id,
                rol: usuario.rol
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || '8h'
            }
        );

        // Responder al cliente
        return res.json({
            mensaje: 'Inicio de sesión exitoso',
            token,
            usuario: {
                id: usuario.id,
                nombre: usuario.nombre,
                apellido: usuario.apellido,
                email: usuario.email,
                rol_id: usuario.rol_id,
                rol: usuario.rol
            }
        });

    } catch (error) {
        console.error('Error al iniciar sesión:', error.message);

        return res.status(500).json({
            mensaje: 'Error interno al iniciar sesión'
        });
    }
});

export default router;
