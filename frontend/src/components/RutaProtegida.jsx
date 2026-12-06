
import { Navigate, Outlet } from 'react-router-dom'
import {
  obtenerToken,
  obtenerUsuario
} from '../services/authService'

function RutaProtegida({ rolesPermitidos = [] }) {
  const token = obtenerToken()
  const usuario = obtenerUsuario()

  // Comprobar si existe una sesión
  if (!token || !usuario) {
    return <Navigate to="/login" replace />
  }

  // Comprobar permisos según el rol
  if (rolesPermitidos.length > 0) {
    const rolUsuario = String(usuario.rol || '')
      .trim()
      .toLowerCase()

    const rolesAutorizados = rolesPermitidos.map(rol =>
      String(rol).trim().toLowerCase()
    )

    if (!rolesAutorizados.includes(rolUsuario)) {
      return <Navigate to="/dashboard" replace />
    }
  }

  return <Outlet />
}

export default RutaProtegida
