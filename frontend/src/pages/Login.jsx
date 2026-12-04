
import { useState } from 'react'
import './Login.css'

function Login() {
  const [showPassword, setShowPassword] = useState(false)

  const handleSubmit = (event) => {
    event.preventDefault()
    alert('La autenticación se conectará próximamente.')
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
            Todo tu inventario.
            <br />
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
              <label htmlFor="usuario">Usuario</label>
              <input
                type="text"
                id="usuario"
                placeholder="Ingresa tu usuario"
                autoComplete="username"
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
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={
                    showPassword
                      ? 'Ocultar contraseña'
                      : 'Mostrar contraseña'
                  }
                >
                  {showPassword ? 'Ocultar' : 'Mostrar'}
                </button>
              </div>
            </div>

            <button type="submit" className="login-button">
              Iniciar sesión
              <span>→</span>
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
