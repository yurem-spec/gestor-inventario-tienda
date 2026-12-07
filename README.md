# Gestor de Inventario para una Tienda de Componentes de PC

## Descripción

Sistema web desarrollado para administrar el inventario de una tienda de componentes de computadora. Permite gestionar productos, categorías, usuarios, entradas de mercadería y ventas, manteniendo actualizado el stock.

## Tecnologías utilizadas

**Frontend**
- React
- Vite
- React Router DOM

**Backend**
- Node.js
- Express
- MySQL
- mysql2
- JWT y bcryptjs

**Herramientas**
- Git y GitHub
- MySQL Workbench
- Visual Studio Code

## Funcionalidades

- Inicio de sesión y autenticación.
- Gestión de usuarios con roles de Administrador y Vendedor.
- Registro, consulta, modificación y desactivación de productos.
- Administración de categorías.
- Registro de entradas de mercadería.
- Registro de ventas con uno o varios productos.
- Actualización automática del stock.
- Validación para impedir ventas superiores al stock disponible.
- Alertas de productos con stock bajo.
- Consulta del historial de ventas.

## Estructura del proyecto

```text
gestor-inventario-tienda/
├── backend/
│   ├── scripts/
│   ├── src/
│   │   ├── config/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── controllers/
│   │   └── server.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   └── package.json
└── database/
    └── gestor_inventario.sql
```

## Requisitos previos

- Node.js y npm.
- MySQL Server.
- MySQL Workbench (recomendado).
- Git.

## Instalación y configuración

### 1. Clonar el repositorio

```bash
git clone https://github.com/yurem-spec/gestor-inventario-tienda.git
cd gestor-inventario-tienda
```

### 2. Configurar la base de datos

1. Iniciar MySQL Server.
2. Crear la base de datos `gestor_inventario`.
3. Importar el archivo `database/gestor_inventario.sql` desde MySQL Workbench.

### 3. Configurar el backend

Abrir una terminal dentro de la carpeta `backend`:

```bash
cd backend
npm install
```

Crear un archivo `.env` tomando como referencia `.env.example` y completar las credenciales de MySQL y la clave secreta JWT.

Configurar las variables necesarias:

```env
PORT=3000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=tu_contraseña
DB_NAME=gestor_inventario
DB_ALLOW_PUBLIC_KEY_RETRIEVAL=false
JWT_SECRET=coloca_una_clave_secreta_segura
JWT_EXPIRES_IN=8h
ADMIN_PASSWORD=coloca_una_contraseña_segura
```

Crear el usuario administrador:

```bash
node scripts/crear-admin.js
```

Iniciar el servidor:

```bash
npm run dev
```

### 4. Configurar el frontend

Abrir otra terminal dentro de la carpeta `frontend`:

```bash
cd frontend
npm install
npm run dev
```

Abrir en el navegador la dirección local que indique Vite, normalmente:

```text
http://localhost:5173
```

## Ejecución

Para utilizar el sistema deben estar activos tanto el servidor backend como el frontend, además del servicio MySQL.

## Equipo de desarrollo

Proyecto académico desarrollado en equipo para la materia de Tecnologías Emergentes, Ingeniería de Sistemas.