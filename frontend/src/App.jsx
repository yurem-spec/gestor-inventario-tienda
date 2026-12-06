
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from 'react-router-dom'

import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Productos from './pages/Productos'
import RutaProtegida from './components/RutaProtegida'

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Rutas públicas */}
        <Route path="/login" element={<Login />} />

        {/* Rutas para administrador y vendedor */}
        <Route element={<RutaProtegida />}>
          <Route
            path="/dashboard"
            element={<Dashboard />}
          />

          <Route
            path="/productos"
            element={<Productos />}
          />
        </Route>

        {/* Rutas exclusivas del administrador */}
        <Route
          element={
            <RutaProtegida
              rolesPermitidos={['Administrador']}
            />
          }
        >
          {/* Aquí agregaremos las páginas administrativas */}
        </Route>

        {/* Redirecciones */}
        <Route
          path="/"
          element={<Navigate to="/login" replace />}
        />

        <Route
          path="*"
          element={<Navigate to="/dashboard" replace />}
        />

      </Routes>
    </BrowserRouter>
  )
}

export default App
