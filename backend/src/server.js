import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import pool from './config/db.js';

import authRoutes from './routes/auth.routes.js';
import usuarioRoutes from './routes/usuario.routes.js';
import ventaRoutes from './routes/venta.routes.js';
import categoriaRoutes from './routes/categoria.routes.js';
import productoRoutes from './routes/producto.routes.js';
import entradaRoutes from './routes/entrada.routes.js';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Ruta principal
app.get('/', (req, res) => {
  res.json({
    ok: true,
    mensaje: 'API del Gestor de Inventario funcionando correctamente'
  });
});

// Comprobar conexion con MySQL
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');

    res.json({
      ok: true,
      mensaje: 'Servidor y base de datos operativos'
    });
  } catch (error) {
    console.error('Error en /api/health:', error);

    res.status(500).json({
      ok: false,
      mensaje: 'Error de conexion con la base de datos'
    });
  }
});

// Registrar rutas de los modulos
app.use('/api/auth', authRoutes);
app.use('/api/usuarios', usuarioRoutes);
app.use('/api/ventas', ventaRoutes);
app.use('/api/categorias', categoriaRoutes);
app.use('/api/productos', productoRoutes);
app.use('/api/entradas', entradaRoutes);

// Ruta no encontrada
app.use((req, res) => {
  res.status(404).json({
    ok: false,
    mensaje: 'La ruta solicitada no existe'
  });
});

// Manejo de errores generales
app.use((err, req, res, next) => {
  console.error('Error no controlado:', err);

  res.status(err.status || 500).json({
    ok: false,
    mensaje: err.message || 'Error interno del servidor'
  });
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`Servidor ejecutandose en http://localhost:${PORT}`);
});