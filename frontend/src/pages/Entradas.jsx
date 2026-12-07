
import { useEffect, useState } from 'react'
import { api } from '../services/api'
import { obtenerUsuario } from '../services/authService'
import './Entradas.css'

function Entradas() {
  const usuario = obtenerUsuario()
  const esAdministrador =
    Number(usuario?.rol_id) === 1 ||
    usuario?.rol?.toLowerCase() === 'administrador'

  const [entradas, setEntradas] = useState([])
  const [productos, setProductos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [mostrarFormulario, setMostrarFormulario] = useState(false)

  const [observacion, setObservacion] = useState('')
  const [productoId, setProductoId] = useState('')
  const [cantidad, setCantidad] = useState(1)
  const [costoUnitario, setCostoUnitario] = useState('')

  const cargarEntradas = async () => {
    try {
      setError('')
      const respuesta = await api('/entradas')
      setEntradas(respuesta.data || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setCargando(false)
    }
  }

  const cargarProductos = async () => {
    try {
      const respuesta = await api('/productos')
      setProductos(respuesta.data || [])
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => {
    cargarEntradas()
    cargarProductos()
  }, [])

  const registrarEntrada = async (e) => {
    e.preventDefault()
    setError('')
    setMensaje('')

    if (!productoId || Number(cantidad) <= 0 || Number(costoUnitario) < 0) {
      setError('Selecciona un producto e introduce cantidades y costos válidos.')
      return
    }

    try {
      await api('/entradas', {
        method: 'POST',
        body: JSON.stringify({
          observacion,
          detalles: [
            {
              producto_id: Number(productoId),
              cantidad: Number(cantidad),
              costo_unitario: Number(costoUnitario)
            }
          ]
        })
      })

      setMensaje('Entrada registrada correctamente. El stock fue actualizado.')
      setObservacion('')
      setProductoId('')
      setCantidad(1)
      setCostoUnitario('')
      setMostrarFormulario(false)

      await cargarEntradas()
      await cargarProductos()
    } catch (err) {
      setError(err.message)
    }
  }

  const formatoFecha = (fecha) => {
    return fecha
      ? new Date(fecha).toLocaleString('es-BO')
      : 'Sin fecha'
  }

  return (
    <main className="entradas-contenedor">
      <header className="entradas-encabezado">
        <div>
          <h1>Entradas de productos</h1>
          <p>Consulta y administra el ingreso de productos al inventario.</p>
        </div>

        {esAdministrador && (
          <button
            className="entrada-boton-principal"
            onClick={() => setMostrarFormulario(!mostrarFormulario)}
          >
            {mostrarFormulario ? 'Cancelar' : '+ Registrar entrada'}
          </button>
        )}
      </header>

      {error && <div className="entrada-alerta error">{error}</div>}
      {mensaje && <div className="entrada-alerta exito">{mensaje}</div>}

      {esAdministrador && mostrarFormulario && (
        <section className="entrada-formulario">
          <h2>Registrar nueva entrada</h2>

          <form onSubmit={registrarEntrada}>
            <label>Producto</label>
            <select
              value={productoId}
              onChange={(e) => setProductoId(e.target.value)}
              required
            >
              <option value="">Selecciona un producto</option>
              {productos.map((producto) => (
                <option key={producto.id} value={producto.id}>
                  {producto.codigo} - {producto.nombre}
                </option>
              ))}
            </select>

            <div className="entrada-campos">
              <div>
                <label>Cantidad</label>
                <input
                  type="number"
                  min="1"
                  value={cantidad}
                  onChange={(e) => setCantidad(e.target.value)}
                  required
                />
              </div>

              <div>
                <label>Costo unitario (Bs)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={costoUnitario}
                  onChange={(e) => setCostoUnitario(e.target.value)}
                  required
                />
              </div>
            </div>

            <label>Observación</label>
            <textarea
              value={observacion}
              onChange={(e) => setObservacion(e.target.value)}
              placeholder="Motivo o detalle de la entrada (opcional)"
            />

            <button type="submit" className="entrada-boton-principal">
              Guardar entrada
            </button>
          </form>
        </section>
      )}

      <section className="entradas-tabla-contenedor">
        <h2>Historial de entradas</h2>

        {cargando ? (
          <p>Cargando entradas...</p>
        ) : entradas.length === 0 ? (
          <p>No hay entradas registradas.</p>
        ) : (
          <div className="entradas-tabla-scroll">
            <table className="entradas-tabla">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Fecha</th>
                  <th>Responsable</th>
                  <th>Productos</th>
                  <th>Total (Bs)</th>
                  <th>Observación</th>
                </tr>
              </thead>

              <tbody>
                {entradas.map((entrada) => (
                  <tr key={entrada.id}>
                    <td>#{entrada.id}</td>
                    <td>{formatoFecha(entrada.fecha)}</td>
                    <td>
                      {entrada.usuario_nombre} {entrada.usuario_apellido}
                    </td>
                    <td>
                      {entrada.detalles?.map((detalle) => (
                        <div key={detalle.id}>
                          {detalle.producto_nombre} × {detalle.cantidad}
                        </div>
                      ))}
                    </td>
                    <td>
                      {Number(entrada.total_entrada || 0).toFixed(2)}
                    </td>
                    <td>{entrada.observacion || '—'}</td>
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

export default Entradas
