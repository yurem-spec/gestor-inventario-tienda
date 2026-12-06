# Frontend – Gestor de Inventario para una Tienda de Componentes de PC

## 1. Descripción del proyecto

Aplicación web desarrollada con React y Vite para gestionar el inventario de una tienda de componentes de PC. Permite administrar productos, consultar entradas, registrar ventas, visualizar el historial de ventas y controlar los productos con stock bajo.

## 2. Tecnologías utilizadas

- React
- Vite
- JavaScript
- CSS
- React Router DOM
- Fetch API
- Node.js y npm

## 3. Requisitos previos

Antes de ejecutar el proyecto, es necesario tener instalado:

- Node.js
- npm
- Backend del sistema en funcionamiento.
- Base de datos MySQL configurada desde el backend.

## 4. Instalación

Clonar el repositorio y acceder a la carpeta del frontend:

```bash
cd frontend
```

Instalar las dependencias:

```bash
npm install
```

## 5. Ejecución del proyecto

Iniciar el servidor de desarrollo:

```bash
npm run dev
```

Vite mostrará la dirección local para acceder a la aplicación, normalmente:

```text
http://localhost:5173
```

## 6. Compilación para producción

Para generar la versión de producción:

```bash
npm run build
```

Para visualizar la compilación:

```bash
npm run preview
```

## 7. Funcionalidades implementadas

- Inicio de sesión.
- Navegación protegida mediante autenticación.
- Control de acceso según roles de usuario.
- Visualización de productos.
- Consulta de productos con stock bajo.
- Registro y consulta de entradas.
- Registro de ventas con varios productos.
- Historial de ventas para administradores.
- Gestión de usuarios para administradores.
- Actualización del inventario después de registrar ventas.

## 8. Estructura principal

```text
frontend/
├── public/
├── src/
│   ├── components/
│   │   └── RutaProtegida.jsx
│   ├── pages/
│   │   ├── Dashboard.jsx
│   │   ├── Login.jsx
│   │   ├── Productos.jsx
│   │   ├── Ventas.jsx
│   │   ├── Entradas.jsx
│   │   ├── StockBajo.jsx
│   │   └── Usuarios.jsx
│   ├── services/
│   │   ├── api.js
│   │   └── authService.js
│   ├── App.jsx
│   └── main.jsx
├── index.html
├── package.json
└── vite.config.js
```

## 9. Integración con el backend

El frontend se comunica con el backend mediante solicitudes HTTP a la API REST.

Dirección local configurada:

```text
http://localhost:3000/api
```

El backend debe estar ejecutándose para utilizar las funcionalidades que requieren acceso a la base de datos.

## 10. Ejecución

Para trabajar con el sistema se deben iniciar por separado el backend y el frontend.