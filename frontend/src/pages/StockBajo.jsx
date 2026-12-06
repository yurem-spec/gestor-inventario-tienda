
import { useCallback, useEffect, useState } from 'react'
import { api } from '../services/api'
import './StockBajo.css'

function StockBajo() {
  const [productos, setProductos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  const cargarProductos = useCallback(async () => {
    try {
      setCargando(true)
      setError('')

      const respuesta = await api('/productos/stock-bajo')
      setProductos(respuesta.data || [])
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los productos.')
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    cargarProductos()
  }, [cargarProductos])

  return (
    <main className="stock-page">
      <header className="stock-header">
        <div>
          <h1>Alertas de stock bajo</h1>
          <p>Productos que necesitan reposición.</p>
        </div>

        <button onClick={cargarProductos}>
          Actualizar
        </button>
      </header>

      {error && <div className="stock-error">{error}</div>}

      {cargando ? (
        <p>Cargando productos...</p>
      ) : productos.length === 0 ? (
        <div className="stock-empty">
          No hay productos con stock bajo.
        </div>
      ) : (
        <section className="stock-card">
          <p className="stock-total">
            Productos que requieren atención: {productos.length}
          </p>

          <div className="stock-table-container">
            <table className="stock-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Producto</th>
                  <th>Categoría</th>
                  <th>Stock actual</th>
                  <th>Stock mínimo</th>
                  <th>Estado</th>
                </tr>
              </thead>

              <tbody>
                {productos.map(producto => (
                  <tr key={producto.id}>
                    <td>{producto.codigo}</td>
                    <td>{producto.nombre}</td>
                    <td>{producto.categoria_nombre || 'Sin categoría'}</td>
                    <td>{producto.stock}</td>
                    <td>{producto.stock_minimo}</td>
                    <td>
                      <span className={
                        Number(producto.stock) === 0
                          ? 'stock-badge sin-stock'
                          : 'stock-badge bajo'
                      }>
                        {Number(producto.stock) === 0
                          ? 'Sin stock'
                          : 'Stock bajo'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  )
}

export default StockBajo
