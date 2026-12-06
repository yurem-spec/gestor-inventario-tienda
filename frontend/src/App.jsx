
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom'

import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Productos from './pages/Productos'
import RutaProtegida from './components/RutaProtegida'

import StockBajo from './pages/StockBajo'
import Ventas from './pages/Ventas'
import Entradas from './pages/Entradas'
import Usuarios from './pages/Usuarios'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Acceso público */}
        <Route path="/login" element={<Login />} />

        {/* Módulos disponibles para usuarios autenticados */}
        <Route element={<RutaProtegida />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/productos" element={<Productos />} />
          <Route path="/stock-bajo" element={<StockBajo />} />
          <Route path="/entradas" element={<Entradas />} />
          <Route path="/ventas" element={<Ventas />} />
        </Route>

        {/* Módulo exclusivo del administrador */}
        <Route
          element={
            <RutaProtegida rolesPermitidos={['Administrador']} />
          }
        >
          <Route path="/usuarios" element={<Usuarios />} />
        </Route>

        {/* Redirecciones */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
