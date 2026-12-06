
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './Login.css'
import { iniciarSesion } from '../services/authService'

function Login() {
  const [showPassword, setShowPassword] = useState(false)
  const [identificador, setIdentificador] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  const navigate = useNavigate()

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setCargando(true)

    try {
      await iniciarSesion(identificador, password)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(err.message || 'Error al iniciar sesión')
    } finally {
      setCargando(false)
    }
  }

  return (
    <main className="login-page">
      <header className="login-header">
        <a href="/login" className="brand">
          <span className="brand-icon">T</span>
          TECHNOVA
        </a>
        <span className="system-label">
          SISTEMA DE GESTIÓN DE INVENTARIO
        </span>
      </header>

      <section className="login-layout">
        <div className="welcome-section">
          <span className="welcome-tag">
            <span className="status-dot"></span>
            CONTROL INTELIGENTE
          </span>

          <h1>
            Todo tu inventario.<br />
            <span>En un solo lugar.</span>
          </h1>

          <p className="welcome-description">
            Gestiona productos, controla existencias y administra
            las operaciones de tu tienda desde una sola plataforma.
          </p>

          <div className="mascot-container">
            <img
              src="/nova.gif"
              alt="Nova, la mascota de TECHNOVA"
              className="nova-mascot"
            />
            <div className="mascot-message">
              <strong>¡Hola! Soy Nova</strong>
              <span>Tu inventario, bajo control.</span>
            </div>
          </div>
        </div>

        <div className="login-card">
          <div className="card-heading">
            <span className="card-icon">↗</span>
            <span className="card-label">ACCESO AL SISTEMA</span>
          </div>

          <h2>Bienvenido de nuevo</h2>
          <p className="card-description">
            Ingresa tus credenciales para continuar.
          </p>

          <form onSubmit={handleSubmit}>
            <div className="input-group">
              <label htmlFor="usuario">Correo electrónico</label>
              <input
                type="email"
                id="usuario"
                placeholder="Ingresa tu correo"
                autoComplete="username"
                value={identificador}
                onChange={(e) => setIdentificador(e.target.value)}
                required
              />
            </div>

            <div className="input-group">
              <label htmlFor="password">Contraseña</label>
              <div className="password-wrapper">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  placeholder="Ingresa tu contraseña"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {showPassword ? 'Ocultar' : 'Mostrar'}
                </button>
              </div>
            </div>

            {error && (
              <p className="login-error" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="login-button"
              disabled={cargando}
            >
              {cargando ? 'Ingresando...' : 'Iniciar sesión'}
              {!cargando && <span>→</span>}
            </button>
          </form>

          <div className="security-note">
            <span>●</span>
            Acceso exclusivo para usuarios autorizados
          </div>
        </div>
      </section>

      <footer className="login-footer">
        <span>© 2026 TECHNOVA</span>
        <span>Gestión eficiente. Control total.</span>
      </footer>
    </main>
  )
}

export default Login
