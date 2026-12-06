
import { useEffect, useState } from 'react'
import { api } from '../services/api'
import './Usuarios.css'

const formularioInicial = {
  nombre: '',
  apellido: '',
  email: '',
  password: '',
  rol_id: '2'
}

function Usuarios() {
  const [usuarios, setUsuarios] = useState([])
  const [formulario, setFormulario] = useState(formularioInicial)
  const [usuarioEditando, setUsuarioEditando] = useState(null)
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  const cargarUsuarios = async () => {
    try {
      setError('')
      const respuesta = await api('/usuarios')
      setUsuarios(Array.isArray(respuesta) ? respuesta : [])
    } catch (err) {
      setError(err.message)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargarUsuarios()
  }, [])

  const cambiarCampo = (e) => {
    const { name, value } = e.target
    setFormulario((actual) => ({
      ...actual,
      [name]: value
    }))
  }

  const abrirRegistro = () => {
    setUsuarioEditando(null)
    setFormulario(formularioInicial)
    setMostrarFormulario(true)
    setError('')
    setMensaje('')
  }

  const abrirEdicion = (usuario) => {
    setUsuarioEditando(usuario.id)
    setFormulario({
      nombre: usuario.nombre || '',
      apellido: usuario.apellido || '',
      email: usuario.email || '',
      password: '',
      rol_id: String(usuario.rol_id)
    })
    setMostrarFormulario(true)
    setError('')
    setMensaje('')
  }

  const guardarUsuario = async (e) => {
    e.preventDefault()
    setError('')
    setMensaje('')

    if (
      !formulario.nombre.trim() ||
      !formulario.apellido.trim() ||
      !formulario.email.trim()
    ) {
      setError('Completa todos los campos obligatorios.')
      return
    }

    if (!usuarioEditando && !formulario.password.trim()) {
      setError('La contraseña es obligatoria para registrar un usuario.')
      return
    }

    const datos = {
      nombre: formulario.nombre.trim(),
      apellido: formulario.apellido.trim(),
      email: formulario.email.trim(),
      rol_id: Number(formulario.rol_id)
    }

    if (!usuarioEditando) {
      datos.password = formulario.password
    }

    try {
      setGuardando(true)

      if (usuarioEditando) {
        await api(`/usuarios/${usuarioEditando}`, {
          method: 'PUT',
          body: JSON.stringify(datos)
        })
        setMensaje('Usuario actualizado correctamente.')
      } else {
        await api('/usuarios', {
          method: 'POST',
          body: JSON.stringify(datos)
        })
        setMensaje('Usuario registrado correctamente.')
      }

      setFormulario(formularioInicial)
      setUsuarioEditando(null)
      setMostrarFormulario(false)
      await cargarUsuarios()
    } catch (err) {
      setError(err.message)
    } finally {
      setGuardando(false)
    }
  }

  const cambiarEstado = async (usuario) => {
    const accion = Number(usuario.estado) === 1 ? 'desactivar' : 'activar'

    if (!window.confirm(`¿Deseas ${accion} a ${usuario.nombre} ${usuario.apellido}?`)) {
      return
    }

    setError('')
    setMensaje('')

    try {
      await api(`/usuarios/${usuario.id}/${accion}`, {
        method: 'PATCH'
      })

      setMensaje(`Usuario ${accion === 'activar' ? 'activado' : 'desactivado'} correctamente.`)
      await cargarUsuarios()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <main className="usuarios-contenedor">
      <header className="usuarios-encabezado">
        <div>
          <h1>Gestión de usuarios</h1>
          <p>Administra las cuentas y los permisos del sistema.</p>
        </div>

        <button
          className="usuarios-boton-principal"
          onClick={abrirRegistro}
        >
          + Registrar usuario
        </button>
      </header>

      {error && <div className="usuarios-alerta error">{error}</div>}
      {mensaje && <div className="usuarios-alerta exito">{mensaje}</div>}

      {mostrarFormulario && (
        <section className="usuarios-formulario">
          <h2>{usuarioEditando ? 'Editar usuario' : 'Registrar usuario'}</h2>

          <form onSubmit={guardarUsuario}>
            <div className="usuarios-campos">
              <div>
                <label>Nombre</label>
                <input
                  name="nombre"
                  value={formulario.nombre}
                  onChange={cambiarCampo}
                  required
                />
              </div>

              <div>
                <label>Apellido</label>
                <input
                  name="apellido"
                  value={formulario.apellido}
                  onChange={cambiarCampo}
                  required
                />
              </div>
            </div>

            <label>Correo electrónico</label>
            <input
              type="email"
              name="email"
              value={formulario.email}
              onChange={cambiarCampo}
              required
            />

            {!usuarioEditando && (
              <>
                <label>Contraseña</label>
                <input
                  type="password"
                  name="password"
                  value={formulario.password}
                  onChange={cambiarCampo}
                  minLength="8"
                  required
                />
              </>
            )}

            <label>Rol</label>
            <select
              name="rol_id"
              value={formulario.rol_id}
              onChange={cambiarCampo}
            >
              <option value="1">Administrador</option>
              <option value="2">Vendedor</option>
            </select>

            <div className="usuarios-acciones-formulario">
              <button
                type="submit"
                className="usuarios-boton-principal"
                disabled={guardando}
              >
                {guardando ? 'Guardando...' : 'Guardar'}
              </button>

              <button
                type="button"
                className="usuarios-boton-secundario"
                onClick={() => setMostrarFormulario(false)}
              >
                Cancelar
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="usuarios-tabla-contenedor">
        <h2>Usuarios registrados</h2>

        {cargando ? (
          <p>Cargando usuarios...</p>
        ) : usuarios.length === 0 ? (
          <p>No hay usuarios registrados.</p>
        ) : (
          <div className="usuarios-tabla-scroll">
            <table className="usuarios-tabla">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nombre completo</th>
                  <th>Correo</th>
                  <th>Rol</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>

              <tbody>
                {usuarios.map((usuario) => (
                  <tr key={usuario.id}>
                    <td>#{usuario.id}</td>
                    <td>{usuario.nombre} {usuario.apellido}</td>
                    <td>{usuario.email}</td>
                    <td>{usuario.rol}</td>
                    <td>
                      <span className={
                        Number(usuario.estado) === 1
                          ? 'usuario-estado activo'
                          : 'usuario-estado inactivo'
                      }>
                        {Number(usuario.estado) === 1 ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td>
                      <div className="usuarios-acciones">
                        <button
                          className="usuario-boton-editar"
                          onClick={() => abrirEdicion(usuario)}
                        >
                          Editar
                        </button>

                        <button
                          className={
                            Number(usuario.estado) === 1
                              ? 'usuario-boton-desactivar'
                              : 'usuario-boton-activar'
                          }
                          onClick={() => cambiarEstado(usuario)}
                        >
                          {Number(usuario.estado) === 1 ? 'Desactivar' : 'Activar'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  )
}

export default Usuarios
