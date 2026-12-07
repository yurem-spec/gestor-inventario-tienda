
import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '../services/api'
import { obtenerUsuario } from '../services/authService'
import './Ventas.css'

function Ventas() {
  const usuario = obtenerUsuario()

  const esAdmin =
    Number(usuario?.rol_id) === 1 ||
    String(usuario?.rol || '').trim().toLowerCase() === 'administrador'

  const [productos, setProductos] = useState([])
  const [ventas, setVentas] = useState([])
  const [productoId, setProductoId] = useState('')
  const [cantidad, setCantidad] = useState(1)
  const [observacion, setObservacion] = useState('')
  const [carrito, setCarrito] = useState([])

  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  const [ventaSeleccionada, setVentaSeleccionada] = useState(null)
  const [cargandoDetalle, setCargandoDetalle] = useState(false)
  const [errorDetalle, setErrorDetalle] = useState('')

  const cargarDatos = useCallback(async () => {
    try {
      setCargando(true)
      setError('')

      const solicitudes = [api('/productos')]

      if (esAdmin) {
        solicitudes.push(api('/ventas'))
      }

      const resultados = await Promise.all(solicitudes)

      setProductos(
        Array.isArray(resultados[0]?.data)
          ? resultados[0].data.filter(p => p.estado === 'activo')
          : []
      )

      if (esAdmin) {
        setVentas(
          Array.isArray(resultados[1]?.ventas)
            ? resultados[1].ventas
            : []
        )
      }
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los datos.')
    } finally {
      setCargando(false)
    }
  }, [esAdmin])

  useEffect(() => {
    cargarDatos()
  }, [cargarDatos])

  const total = useMemo(() => {
    return carrito.reduce(
      (acumulado, item) =>
        acumulado + Number(item.precio_venta) * item.cantidad,
      0
    )
  }, [carrito])

  const agregarProducto = () => {
    setError('')
    setMensaje('')

    const producto = productos.find(
      p => Number(p.id) === Number(productoId)
    )

    const cantidadSolicitada = Number(cantidad)

    if (!producto) {
      setError('Selecciona un producto.')
      return
    }

    if (
      !Number.isSafeInteger(cantidadSolicitada) ||
      cantidadSolicitada <= 0
    ) {
      setError('La cantidad debe ser un número entero mayor a cero.')
      return
    }

    const existente = carrito.find(
      item => Number(item.producto_id) === Number(producto.id)
    )

    const cantidadEnCarrito = existente?.cantidad || 0
    const nuevaCantidad = cantidadEnCarrito + cantidadSolicitada

    if (nuevaCantidad > Number(producto.stock)) {
      setError(
        `Stock insuficiente de ${producto.nombre}. Disponible: ${producto.stock}.`
      )
      return
    }

    if (existente) {
      setCarrito(actual =>
        actual.map(item =>
          Number(item.producto_id) === Number(producto.id)
            ? { ...item, cantidad: nuevaCantidad }
            : item
        )
      )
    } else {
      setCarrito(actual => [
        ...actual,
        {
          producto_id: Number(producto.id),
          nombre: producto.nombre,
          codigo: producto.codigo,
          precio_venta: Number(producto.precio_venta),
          stock: Number(producto.stock),
          cantidad: cantidadSolicitada,
        },
      ])
    }

    setProductoId('')
    setCantidad(1)
  }

  const cambiarCantidad = (id, nuevaCantidad) => {
    const cantidadNumerica = Number(nuevaCantidad)
    const producto = carrito.find(
      item => Number(item.producto_id) === Number(id)
    )

    if (
      !producto ||
      !Number.isSafeInteger(cantidadNumerica) ||
      cantidadNumerica <= 0 ||
      cantidadNumerica > producto.stock
    ) {
      return
    }

    setCarrito(actual =>
      actual.map(item =>
        Number(item.producto_id) === Number(id)
          ? { ...item, cantidad: cantidadNumerica }
          : item
      )
    )
  }

  const quitarProducto = id => {
    setCarrito(actual =>
      actual.filter(item => Number(item.producto_id) !== Number(id))
    )
  }

  const registrarVenta = async event => {
    event.preventDefault()

    setError('')
    setMensaje('')

    if (carrito.length === 0) {
      setError('Agrega al menos un producto a la venta.')
      return
    }

    try {
      setGuardando(true)

      const respuesta = await api('/ventas', {
        method: 'POST',
        body: JSON.stringify({
          productos: carrito.map(item => ({
            producto_id: Number(item.producto_id),
            cantidad: Number(item.cantidad),
          })),
          observacion: observacion.trim(),
        }),
      })

      setMensaje(
        respuesta.mensaje || 'Venta registrada correctamente.'
      )

      setCarrito([])
      setObservacion('')
      setProductoId('')
      setCantidad(1)

      await cargarDatos()
    } catch (err) {
      setError(err.message || 'No se pudo registrar la venta.')
    } finally {
      setGuardando(false)
    }
  }

  const verDetalle = async id => {
    try {
      setCargandoDetalle(true)
      setErrorDetalle('')
      setVentaSeleccionada(null)

      const respuesta = await api(`/ventas/${id}`)
      setVentaSeleccionada(respuesta.venta)
    } catch (err) {
      setErrorDetalle(err.message || 'No se pudo cargar el detalle.')
    } finally {
      setCargandoDetalle(false)
    }
  }

  const formatoFecha = fecha => {
    if (!fecha) return 'Sin fecha'

    const fechaValida = new Date(fecha)

    return Number.isNaN(fechaValida.getTime())
      ? 'Fecha no disponible'
      : fechaValida.toLocaleString('es-BO')
  }

  return (
    <main className="ventas-page">
      <header className="ventas-header">
        <div>
          <h1>Gestión de ventas</h1>
          <p>Registra ventas y administra los movimientos comerciales.</p>
        </div>

        <button type="button" onClick={cargarDatos}>
          Actualizar
        </button>
      </header>

      {error && <div className="ventas-error">{error}</div>}
      {mensaje && <div className="ventas-success">{mensaje}</div>}

      {cargando ? (
        <p>Cargando información...</p>
      ) : (
        <>
          <section className="ventas-card">
            <div className="ventas-section-heading">
              <div>
                <h2>Nueva venta</h2>
                <p>Selecciona los productos y las cantidades.</p>
              </div>
            </div>

            <div className="ventas-product-selector">
              <div>
                <label htmlFor="productoVenta">Producto</label>
                <select
                  id="productoVenta"
                  value={productoId}
                  onChange={event => setProductoId(event.target.value)}
                >
                  <option value="">Seleccionar producto</option>
                  {productos.map(producto => (
                    <option
                      key={producto.id}
                      value={producto.id}
                      disabled={Number(producto.stock) <= 0}
                    >
                      {producto.nombre} — Stock: {producto.stock} — Bs{' '}
                      {Number(producto.precio_venta).toFixed(2)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="cantidadVenta">Cantidad</label>
                <input
                  id="cantidadVenta"
                  type="number"
                  min="1"
                  step="1"
                  value={cantidad}
                  onChange={event => setCantidad(event.target.value)}
                />
              </div>

              <button type="button" onClick={agregarProducto}>
                Agregar producto
              </button>
            </div>

            {productos.length === 0 && (
              <p>No hay productos activos disponibles para vender.</p>
            )}

            <div className="ventas-table-container">
              <table className="ventas-table">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>Precio unitario</th>
                    <th>Cantidad</th>
                    <th>Subtotal</th>
                    <th>Acción</th>
                  </tr>
                </thead>

                <tbody>
                  {carrito.length === 0 ? (
                    <tr>
                      <td colSpan="5">
                        No hay productos agregados.
                      </td>
                    </tr>
                  ) : (
                    carrito.map(item => (
                      <tr key={item.producto_id}>
                        <td>{item.nombre}</td>
                        <td>
                          Bs {Number(item.precio_venta).toFixed(2)}
                        </td>
                        <td>
                          <input
                            type="number"
                            min="1"
                            max={item.stock}
                            value={item.cantidad}
                            onChange={event =>
                              cambiarCantidad(
                                item.producto_id,
                                event.target.value
                              )
                            }
                          />
                          <small>Stock: {item.stock}</small>
                        </td>
                        <td>
                          Bs{' '}
                          {(
                            Number(item.precio_venta) * item.cantidad
                          ).toFixed(2)}
                        </td>
                        <td>
                          <button
                            type="button"
                            onClick={() =>
                              quitarProducto(item.producto_id)
                            }
                          >
                            Quitar
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <form onSubmit={registrarVenta} className="ventas-form">
              <div>
                <label htmlFor="observacionVenta">
                  Observación (opcional)
                </label>
                <textarea
                  id="observacionVenta"
                  maxLength="10000"
                  value={observacion}
                  onChange={event => setObservacion(event.target.value)}
                  placeholder="Detalle adicional de la venta..."
                />
              </div>

              <div className="ventas-total">
                <span>Total de la venta</span>
                <strong>Bs {total.toFixed(2)}</strong>
              </div>

              <button
                type="submit"
                disabled={guardando || carrito.length === 0}
              >
                {guardando ? 'Registrando...' : 'Confirmar venta'}
              </button>
            </form>
          </section>

          {esAdmin && (
            <section className="ventas-card">
              <div className="ventas-section-heading">
                <div>
                  <h2>Historial de ventas</h2>
                  <p>Consulta las operaciones registradas.</p>
                </div>
              </div>

              {ventas.length === 0 ? (
                <div className="ventas-empty">
                  Todavía no hay ventas registradas.
                </div>
              ) : (
                <div className="ventas-table-container">
                  <table className="ventas-table">
                    <thead>
                      <tr>
                        <th>N.º</th>
                        <th>Fecha</th>
                        <th>Usuario</th>
                        <th>Total</th>
                        <th>Observación</th>
                        <th>Acción</th>
                      </tr>
                    </thead>

                    <tbody>
                      {ventas.map(venta => (
                        <tr key={venta.id}>
                          <td>{venta.id}</td>
                          <td>{formatoFecha(venta.fecha)}</td>
                          <td>{venta.usuario || 'No disponible'}</td>
                          <td>
                            Bs {Number(venta.total).toFixed(2)}
                          </td>
                          <td>{venta.observacion || '—'}</td>
                          <td>
                            <button
                              type="button"
                              className="ventas-detail-button"
                              onClick={() => verDetalle(venta.id)}
                            >
                              Ver detalle
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </>
      )}

      {(cargandoDetalle || errorDetalle || ventaSeleccionada) && (
        <div className="ventas-modal-overlay">
          <section className="ventas-modal">
            <button
              type="button"
              className="ventas-close"
              onClick={() => {
                setVentaSeleccionada(null)
                setErrorDetalle('')
              }}
            >
              Cerrar
            </button>

            <h2>Detalle de venta</h2>

            {cargandoDetalle && <p>Cargando detalle...</p>}

            {errorDetalle && (
              <div className="ventas-error">{errorDetalle}</div>
            )}

            {ventaSeleccionada && (
              <>
                <p>
                  <strong>Venta:</strong> #{ventaSeleccionada.id}
                </p>
                <p>
                  <strong>Fecha:</strong>{' '}
                  {formatoFecha(ventaSeleccionada.fecha)}
                </p>
                <p>
                  <strong>Usuario:</strong>{' '}
                  {ventaSeleccionada.usuario || 'No disponible'}
                </p>
                <p>
                  <strong>Total:</strong> Bs{' '}
                  {Number(ventaSeleccionada.total).toFixed(2)}
                </p>

                <div className="ventas-table-container">
                  <table className="ventas-table">
                    <thead>
                      <tr>
                        <th>Producto</th>
                        <th>Cantidad</th>
                        <th>Precio unitario</th>
                        <th>Subtotal</th>
                      </tr>
                    </thead>

                    <tbody>
                      {(ventaSeleccionada.detalles || []).map(detalle => (
                        <tr key={detalle.id}>
                          <td>{detalle.producto}</td>
                          <td>{detalle.cantidad}</td>
                          <td>
                            Bs{' '}
                            {Number(detalle.precio_unitario).toFixed(2)}
                          </td>
                          <td>
                            Bs {Number(detalle.subtotal).toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </main>
  )
}

export default Ventas
