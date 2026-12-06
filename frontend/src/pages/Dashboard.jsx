import { useNavigate } from 'react-router-dom'
import { cerrarSesion, obtenerUsuario } from '../services/authService'
import './Dashboard.css'

function Dashboard() {
  const navigate = useNavigate()
  const usuario = obtenerUsuario()

  const cerrar = () => {
    cerrarSesion()
    navigate('/login')
  }

  const menu = [
    { nombre: 'Dashboard', icono: '▦', ruta: '/dashboard' },
    { nombre: 'Productos', icono: '▣', ruta: '/productos' },
    { nombre: 'Entradas', icono: '↓', ruta: '/entradas' },
    { nombre: 'Ventas', icono: '🛒', ruta: '/ventas' },
    { nombre: 'Historial', icono: '◷', ruta: '/historial' },
    { nombre: 'Usuarios', icono: '♙', ruta: '/usuarios' },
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

        <section className="dashboard-stats">
          <article className="stat-card">
            <div className="stat-icon blue">▣</div>
            <div>
              <span>Productos registrados</span>
              <h3>--</h3>
              <small>Inventario general</small>
            </div>
          </article>

          <article className="stat-card">
            <div className="stat-icon orange">⚠</div>
            <div>
              <span>Stock bajo</span>
              <h3>--</h3>
              <small>Requieren atención</small>
            </div>
          </article>

          <article className="stat-card">
            <div className="stat-icon green">↗</div>
            <div>
              <span>Ventas realizadas</span>
              <h3>--</h3>
              <small>Actividad comercial</small>
            </div>
          </article>

          <article className="stat-card">
            <div className="stat-icon purple">♙</div>
            <div>
              <span>Usuarios registrados</span>
              <h3>--</h3>
              <small>Personal del sistema</small>
            </div>
          </article>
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