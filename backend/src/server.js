
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import usuarioRoutes from './routes/usuario.routes.js';
import authRoutes from './routes/auth.routes.js';
import verificarToken from './middleware/auth.middleware.js';
import verificarRol from './middleware/role.middleware.js';

dotenv.config();

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

// Ruta principal
app.get('/', (req, res) => {
    res.send('API del Gestor de Inventario funcionando correctamente');
});

// Ruta protegida: solo administradores
app.get('/api/prueba-admin', verificarToken, verificarRol(1), (req, res) => {
    res.json({
        mensaje: 'Acceso autorizado para administrador',
        usuario: req.usuario
    });
});

// Rutas
app.use('/api/usuarios', usuarioRoutes);
app.use('/api/auth', authRoutes);

// Servidor
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Servidor ejecutándose en http://localhost:${PORT}`);
});
