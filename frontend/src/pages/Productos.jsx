
import { useCallback, useEffect, useState } from 'react'
import { api } from '../services/api'
import './Productos.css'

const formularioInicial = {
  codigo: '',
  nombre: '',
  descripcion: '',
  categoria_id: '',
  precio_venta: '',
  stock_minimo: 5,
}

function Productos() {
  const [productos, setProductos] = useState([])
  const [categorias, setCategorias] = useState([])
  const [busqueda, setBusqueda] = useState('')
  const [categoriaFiltro, setCategoriaFiltro] = useState('')
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [editando, setEditando] = useState(null)
  const [formulario, setFormulario] = useState(formularioInicial)
  const [guardando, setGuardando] = useState(false)

  const usuario = JSON.parse(localStorage.getItem('usuario') || 'null')
  const esAdministrador =
    Number(usuario?.rol_id) === 1 ||
    usuario?.rol?.toLowerCase() === 'administrador'

  const cargarDatos = useCallback(async () => {
    setCargando(true)
    setError('')

    try {
      const parametros = new URLSearchParams()

      if (busqueda.trim()) parametros.set('q', busqueda.trim())
      if (categoriaFiltro) parametros.set('categoria_id', categoriaFiltro)

      const [respuestaProductos, respuestaCategorias] = await Promise.all([
        api(`/productos?${parametros.toString()}`),
        api('/categorias'),
      ])

      setProductos(respuestaProductos.data || [])
      setCategorias(respuestaCategorias.data || [])
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los productos')
    } finally {
      setCargando(false)
    }
  }, [busqueda, categoriaFiltro])

  useEffect(() => {
    cargarDatos()
  }, [cargarDatos])

  const cambiarCampo = (e) => {
    const { name, value } = e.target
    setFormulario((actual) => ({ ...actual, [name]: value }))
  }

  const abrirNuevo = () => {
    setEditando(null)
    setFormulario(formularioInicial)
    setError('')
    setMensaje('')
    setMostrarFormulario(true)
  }

  const abrirEdicion = (producto) => {
    setEditando(producto.id)
    setFormulario({
      codigo: producto.codigo || '',
      nombre: producto.nombre || '',
      descripcion: producto.descripcion || '',
      categoria_id: String(producto.categoria_id || ''),
      precio_venta: String(producto.precio_venta ?? ''),
      stock_minimo: String(producto.stock_minimo ?? 5),
    })
    setError('')
    setMensaje('')
    setMostrarFormulario(true)
  }

  const guardarProducto = async (e) => {
    e.preventDefault()
    setError('')
    setMensaje('')

    if (!formulario.categoria_id) {
      setError('Selecciona una categoría.')
      return
    }

    const precio = Number(formulario.precio_venta)
    const stockMinimo = Number(formulario.stock_minimo)

    if (!Number.isFinite(precio) || precio <= 0) {
      setError('El precio de venta debe ser mayor que cero.')
      return
    }

    if (!Number.isInteger(stockMinimo) || stockMinimo < 0) {
      setError('El stock mínimo debe ser un número entero igual o mayor a cero.')
      return
    }

    const datos = {
      ...formulario,
      categoria_id: Number(formulario.categoria_id),
      precio_venta: precio,
      stock_minimo: stockMinimo,
    }

    setGuardando(true)

    try {
      if (editando) {
        await api(`/productos/${editando}`, {
          method: 'PUT',
          body: JSON.stringify(datos),
        })
        setMensaje('Producto actualizado correctamente.')
      } else {
        await api('/productos', {
          method: 'POST',
          body: JSON.stringify(datos),
        })
        setMensaje('Producto registrado correctamente.')
      }

      setMostrarFormulario(false)
      setFormulario(formularioInicial)
      setEditando(null)
      await cargarDatos()
    } catch (err) {
      setError(err.message || 'No se pudo guardar el producto.')
    } finally {
      setGuardando(false)
    }
  }

  const desactivarProducto = async (producto) => {
    const confirmar = window.confirm(
      `¿Deseas desactivar el producto "${producto.nombre}"?`
    )

    if (!confirmar) return

    setError('')
    setMensaje('')

    try {
      await api(`/productos/${producto.id}`, { method: 'DELETE' })
      setMensaje('Producto desactivado correctamente.')
      await cargarDatos()
    } catch (err) {
      setError(err.message || 'No se pudo desactivar el producto.')
    }
  }

  return (
    <main className="productos-page">
      <header className="productos-header">
        <div>
          <span className="productos-subtitulo">INVENTARIO</span>
          <h1>Productos</h1>
          <p>Administra los productos de tu tienda.</p>
        </div>

        {esAdministrador && (
          <button className="btn-nuevo" onClick={abrirNuevo}>
            + Nuevo producto
          </button>
        )}
      </header>

      {mensaje && <div className="alerta alerta-exito">{mensaje}</div>}
      {error && <div className="alerta alerta-error">{error}</div>}

      <section className="productos-filtros">
        <input
          type="search"
          placeholder="Buscar por nombre o código..."
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />

        <select
          value={categoriaFiltro}
          onChange={(e) => setCategoriaFiltro(e.target.value)}
        >
          <option value="">Todas las categorías</option>
          {categorias.map((categoria) => (
            <option key={categoria.id} value={categoria.id}>
              {categoria.nombre}
            </option>
          ))}
        </select>

        <button className="btn-recargar" onClick={cargarDatos}>
          Actualizar
        </button>
      </section>

      <section className="productos-tabla-contenedor">
        {cargando ? (
          <p className="estado-tabla">Cargando productos...</p>
        ) : productos.length === 0 ? (
          <p className="estado-tabla">No se encontraron productos.</p>
        ) : (
          <div className="tabla-scroll">
            <table className="productos-tabla">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Producto</th>
                  <th>Categoría</th>
                  <th>Precio</th>
                  <th>Stock</th>
                  <th>Estado</th>
                  {esAdministrador && <th>Acciones</th>}
                </tr>
              </thead>

              <tbody>
                {productos.map((producto) => (
                  <tr key={producto.id}>
                    <td>{producto.codigo}</td>
                    <td>
                      <strong>{producto.nombre}</strong>
                      {producto.descripcion && (
                        <small>{producto.descripcion}</small>
                      )}
                    </td>
                    <td>{producto.categoria_nombre}</td>
                    <td>
                      Bs {Number(producto.precio_venta).toFixed(2)}
                    </td>
                    <td>
                      <span
                        className={
                          Number(producto.stock) <= Number(producto.stock_minimo)
                            ? 'stock-bajo'
                            : 'stock-normal'
                        }
                      >
                        {producto.stock}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`estado-producto ${
                          producto.estado === 'activo' ? 'activo' : 'inactivo'
                        }`}
                      >
                        {producto.estado}
                      </span>
                    </td>

                    {esAdministrador && (
                      <td>
                        <div className="acciones-producto">
                          <button
                            className="btn-editar"
                            onClick={() => abrirEdicion(producto)}
                          >
                            Editar
                          </button>
                          {producto.estado === 'activo' && (
                            <button
                              className="btn-desactivar"
                              onClick={() => desactivarProducto(producto)}
                            >
                              Desactivar
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {mostrarFormulario && (
        <div className="modal-fondo">
          <section className="modal-producto">
            <div className="modal-header">
              <div>
                <span className="productos-subtitulo">
                  GESTIÓN DE INVENTARIO
                </span>
                <h2>{editando ? 'Editar producto' : 'Nuevo producto'}</h2>
              </div>
              <button
                className="btn-cerrar"
                onClick={() => setMostrarFormulario(false)}
                aria-label="Cerrar formulario"
              >
                ×
              </button>
            </div>

            <form onSubmit={guardarProducto}>
              <label>
                Código
                <input
                  name="codigo"
                  value={formulario.codigo}
                  onChange={cambiarCampo}
                  maxLength="50"
                  required
                />
              </label>

              <label>
                Nombre
                <input
                  name="nombre"
                  value={formulario.nombre}
                  onChange={cambiarCampo}
                  maxLength="150"
                  required
                />
              </label>

              <label>
                Descripción
                <textarea
                  name="descripcion"
                  value={formulario.descripcion}
                  onChange={cambiarCampo}
                  maxLength="1000"
                  rows="3"
                />
              </label>

              <label>
                Categoría
                <select
                  name="categoria_id"
                  value={formulario.categoria_id}
                  onChange={cambiarCampo}
                  required
                >
                  <option value="">Seleccionar categoría</option>
                  {categorias.map((categoria) => (
                    <option key={categoria.id} value={categoria.id}>
                      {categoria.nombre}
                    </option>
                  ))}
                </select>
              </label>

              <div className="formulario-dos-columnas">
                <label>
                  Precio de venta (Bs)
                  <input
                    type="number"
                    name="precio_venta"
                    value={formulario.precio_venta}
                    onChange={cambiarCampo}
                    min="0.01"
                    step="0.01"
                    required
                  />
                </label>

                <label>
                  Stock mínimo
                  <input
                    type="number"
                    name="stock_minimo"
                    value={formulario.stock_minimo}
                    onChange={cambiarCampo}
                    min="0"
                    step="1"
                    required
                  />
                </label>
              </div>

              {error && <div className="alerta alerta-error">{error}</div>}

              <div className="modal-acciones">
                <button
                  type="button"
                  className="btn-cancelar"
                  onClick={() => setMostrarFormulario(false)}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn-guardar"
                  disabled={guardando}
                >
                  {guardando
                    ? 'Guardando...'
                    : editando
                      ? 'Guardar cambios'
                      : 'Registrar producto'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  )
}

export default Productos
