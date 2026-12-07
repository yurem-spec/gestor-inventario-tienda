
import bcrypt from 'bcryptjs';
import db from '../src/config/db.js';
import {
    registrarUsuario,
    buscarUsuarioPorEmail,
    buscarRolPorId
} from '../src/models/usuario.model.js';

const crearAdmin = async () => {
    try {
        const nombre = 'Administrador';
        const apellido = 'Principal';
        const email = 'admin@inventario.com';

        // Comprobar si ya existe la cuenta
        const existente = await buscarUsuarioPorEmail(email);

        if (existente) {
            console.log('La cuenta de administrador ya existe.');
            return;
        }

        // Comprobar que exista el rol Administrador
        const rol = await buscarRolPorId(1);

        if (!rol || rol.nombre !== 'Administrador') {
            throw new Error('No se encontró el rol Administrador.');
        }

        // Solicitar la contraseña sin escribirla en el código
        const password = process.env.ADMIN_PASSWORD;

        if (!password || password.length < 8 || password.length > 72) {
            throw new Error('Configura ADMIN_PASSWORD en el archivo .env (8 a 72 caracteres).');
        }

        // Cifrar la contraseña con bcrypt
        const passwordHash = await bcrypt.hash(password, 10);

        // Registrar el administrador
        const id = await registrarUsuario({
            nombre,
            apellido,
            email,
            password: passwordHash,
            rol_id: rol.id
        });

        console.log(`Administrador creado correctamente. ID: ${id}`);
    } catch (error) {
        console.error('Error al crear administrador:', error.message);
        process.exitCode = 1;
    } finally {
        await db.end();
    }
};

crearAdmin();
