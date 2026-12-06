
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { cerrarSesion, obtenerUsuario } from '../services/authService'
import { api } from '../services/api'
import './Dashboard.css'

function obtenerLista(respuesta, claves = []) {
  if (Array.isArray(respuesta)) return respuesta

  for (const clave of claves) {
    if (Array.isArray(respuesta?.[clave])) return respuesta[clave]
  }

  return []
}

function Dashboard() {
  const navigate = useNavigate()
  const usuario = obtenerUsuario()
  const esAdmin =
    Number(usuario?.rol_id) === 1 ||
    String(usuario?.rol || '').toLowerCase() === 'administrador'

  const [estadisticas, setEstadisticas] = useState({
    productos: null,
    stockBajo: null,
    ventas: null,
    usuarios: null,
  })

  const [error, setError] = useState('')

  useEffect(() => {
    const cargarEstadisticas = async () => {
      try {
        setError('')

        const peticiones = [
          api('/productos'),
          api('/productos/stock-bajo'),
        ]

        if (esAdmin) {
          peticiones.push(api('/ventas'))
          peticiones.push(api('/usuarios'))
        }

        const resultados = await Promise.all(peticiones)

        const productos = obtenerLista(resultados[0], ['data', 'productos'])
        const stockBajo = obtenerLista(resultados[1], ['data', 'productos'])

        setEstadisticas({
          productos: productos.length,
          stockBajo: stockBajo.length,
          ventas: esAdmin
            ? obtenerLista(resultados[2], ['ventas', 'data']).length
            : null,
          usuarios: esAdmin
            ? obtenerLista(resultados[3], ['usuarios', 'data']).length
            : null,
        })
      } catch (err) {
        setError(err.message || 'No se pudieron cargar las estadísticas.')
      }
    }

    cargarEstadisticas()
  }, [esAdmin])

  const cerrar = () => {
    cerrarSesion()
    navigate('/login')
  }

  const menu = [
    { nombre: 'Dashboard', icono: '▦', ruta: '/dashboard' },
    { nombre: 'Productos', icono: '▣', ruta: '/productos' },
    { nombre: 'Stock bajo', icono: '⚠', ruta: '/stock-bajo' },
    { nombre: 'Entradas', icono: '↓', ruta: '/entradas' },
    { nombre: 'Ventas', icono: '🛒', ruta: '/ventas' },
    ...(esAdmin ? [{ nombre: 'Usuarios', icono: '♙', ruta: '/usuarios' }] : []),
  ]

  const tarjetas = [
    {
      titulo: 'Productos registrados',
      valor: estadisticas.productos,
      descripcion: 'Inventario general',
      icono: '▣',
      color: 'blue',
    },
    {
      titulo: 'Stock bajo',
      valor: estadisticas.stockBajo,
      descripcion: 'Requieren atención',
      icono: '⚠',
      color: 'orange',
    },
    ...(esAdmin
      ? [
          {
            titulo: 'Ventas realizadas',
            valor: estadisticas.ventas,
            descripcion: 'Actividad comercial',
            icono: '↗',
            color: 'green',
          },
          {
            titulo: 'Usuarios registrados',
            valor: estadisticas.usuarios,
            descripcion: 'Personal del sistema',
            icono: '♙',
            color: 'purple',
          },
        ]
      : []),
  ]

  return (
    <div className="dashboard-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-icon">T</div>
          <div>
            <h2>TECHNOVA</h2>
            <span>GESTIÓN DE INVENTARIO</span>
          </div>
        </div>

        <div className="sidebar-section">MENÚ PRINCIPAL</div>

        <nav className="sidebar-nav">
          {menu.map((item) => (
            <button
              key={item.ruta}
              className={`sidebar-link ${item.ruta === '/dashboard' ? 'active' : ''}`}
              onClick={() => navigate(item.ruta)}
            >
              <span>{item.icono}</span>
              {item.nombre}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-section">CUENTA</div>
          <button className="sidebar-link" onClick={cerrar}>
            <span>↪</span>
            Cerrar sesión
          </button>
        </div>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <h1>Panel principal</h1>
            <p>Resumen general del inventario</p>
          </div>

          <div className="user-info">
            <div className="user-avatar">
              {usuario?.nombre?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div>
              <strong>{usuario?.nombre || 'Usuario'}</strong>
              <span>{usuario?.rol || 'Personal'}</span>
            </div>
          </div>
        </header>

        <section className="welcome-banner">
          <div>
            <span>BIENVENIDO AL SISTEMA</span>
            <h2>Hola, {usuario?.nombre || 'usuario'} 👋</h2>
            <p>Administra los productos y movimientos de tu tienda desde un solo lugar.</p>
          </div>
          <div className="welcome-decoration">📦</div>
        </section>

        {error && <p role="alert">{error}</p>}

        <section className="dashboard-stats">
          {tarjetas.map((tarjeta) => (
            <article className="stat-card" key={tarjeta.titulo}>
              <div className={`stat-icon ${tarjeta.color}`}>
                {tarjeta.icono}
              </div>
              <div>
                <span>{tarjeta.titulo}</span>
                <h3>
                  {tarjeta.valor === null ? '...' : tarjeta.valor ?? '--'}
                </h3>
                <small>{tarjeta.descripcion}</small>
              </div>
            </article>
          ))}
        </section>

        <section className="dashboard-content">
          <article className="content-card">
            <div className="card-heading">
              <div>
                <h3>Accesos rápidos</h3>
                <p>Accede a los módulos del sistema</p>
              </div>
            </div>

            <div className="quick-access">
              <button onClick={() => navigate('/productos')}>
                <span>▣</span>
                <strong>Productos</strong>
                <small>Gestionar inventario</small>
              </button>

              <button onClick={() => navigate('/entradas')}>
                <span>↓</span>
                <strong>Entradas</strong>
                <small>Registrar ingresos</small>
              </button>

              <button onClick={() => navigate('/ventas')}>
                <span>🛒</span>
                <strong>Ventas</strong>
                <small>Registrar ventas</small>
              </button>
            </div>
          </article>

          <article className="content-card activity-card">
            <h3>Estado del sistema</h3>
            <div className="system-status">
              <span className="status-dot"></span>
              <div>
                <strong>Sesión activa</strong>
                <p>Has iniciado sesión correctamente.</p>
              </div>
            </div>
            <div className="system-status">
              <span className="status-dot"></span>
              <div>
                <strong>Panel administrativo</strong>
                <p>Acceso según tu rol de usuario.</p>
              </div>
            </div>
          </article>
        </section>
      </main>
    </div>
  )
}

export default Dashboard
