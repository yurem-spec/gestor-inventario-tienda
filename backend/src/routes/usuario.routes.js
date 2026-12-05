
import express from 'express';
import bcrypt from 'bcryptjs';

import {
    listarUsuarios,
    buscarUsuarioPorId,
    registrarUsuario,
    actualizarUsuario,
    desactivarUsuario,
    buscarUsuarioPorEmail
} from '../models/usuario.model.js';

const router = express.Router();

// GET: Listar usuarios
router.get('/', async (req, res) => {
    try {
        const usuarios = await listarUsuarios();
        res.json(usuarios);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al listar usuarios' });
    }
});

// GET: Buscar usuario por ID
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
            return res.status(400).json({ mensaje: 'ID inválido' });
        }

        const resultado = await buscarUsuarioPorId(id);

        if (!resultado) {
            return res.status(404).json({ mensaje: 'Usuario no encontrado' });
        }

        res.json(resultado);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al buscar usuario' });
    }
});

// POST: Registrar usuario
router.post('/', async (req, res) => {
    try {
        const { nombre, apellido, email, password, rol_id } = req.body;

        if (!nombre || !apellido || !email || !password || !rol_id) {
            return res.status(400).json({
                mensaje: 'Todos los campos son obligatorios'
            });
        }

        const correo = await buscarUsuarioPorEmail(email);

        if (correo) {
            return res.status(409).json({
                mensaje: 'El correo electrónico ya está registrado'
            });
        }

        const passwordHash = await bcrypt.hash(password, 10);

        const id = await registrarUsuario({
            nombre,
            apellido,
            email,
            password: passwordHash,
            rol_id
        });

        res.status(201).json({
            mensaje: 'Usuario registrado correctamente',
            id
        });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al registrar usuario' });
    }
});

// PUT: Actualizar usuario
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { nombre, apellido, email, rol_id } = req.body;

        if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
            return res.status(400).json({ mensaje: 'ID inválido' });
        }

        if (!nombre || !apellido || !email || !rol_id) {
            return res.status(400).json({
                mensaje: 'Todos los campos son obligatorios'
            });
        }

        const resultado = await actualizarUsuario(id, {
            nombre,
            apellido,
            email,
            rol_id
        });

        if (!resultado) {
            return res.status(404).json({
                mensaje: 'Usuario no encontrado o inactivo'
            });
        }

        res.json({ mensaje: 'Usuario actualizado correctamente' });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al actualizar usuario' });
    }
});

// PATCH: Desactivar usuario
router.patch('/:id/desactivar', async (req, res) => {
    try {
        const { id } = req.params;

        if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
            return res.status(400).json({ mensaje: 'ID inválido' });
        }

        const resultado = await desactivarUsuario(id);

        if (!resultado) {
            return res.status(404).json({
                mensaje: 'Usuario no encontrado o ya está inactivo'
            });
        }

        res.json({ mensaje: 'Usuario desactivado correctamente' });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al desactivar usuario' });
    }
});

export default router;
