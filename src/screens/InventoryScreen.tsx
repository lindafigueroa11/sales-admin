import { useEffect, useMemo, useState } from 'react'
import { inventoryService } from '@/domains/inventory/services/inventoryService'
import type { InventoryItem } from '@/domains/inventory/types'
import { productsService } from '@/domains/products/services/productsService'
import { replenishmentService } from '@/domains/replenishment/services/replenishmentService'
import type {
  PurchaseOrder,
  ReplenishmentSuggestion,
} from '@/domains/replenishment/types'

function formatCoverage(days: number | null) {
  if (days === null) return 'Sin ventas recientes'
  if (days < 1) return 'Menos de 1 dia'
  return `${days.toFixed(1)} dias`
}

function getPriorityLabel(priority: ReplenishmentSuggestion['prioridad']) {
  const labels: Record<ReplenishmentSuggestion['prioridad'], string> = {
    critica: 'Critica',
    alta: 'Alta',
    media: 'Media',
    normal: 'Normal',
  }
  return labels[priority]
}

export function InventoryScreen() {
  const [items, setItems] = useState<InventoryItem[]>([])
  const [suggestions, setSuggestions] = useState<ReplenishmentSuggestion[]>([])
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([])
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [query, setQuery] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState<Pick<InventoryItem, 'stockActual' | 'stockMinimo'> | null>(
    null,
  )
  const [loadingReplenishment, setLoadingReplenishment] = useState(false)
  const [creatingOrder, setCreatingOrder] = useState(false)

  const loadInventory = async () => {
    try {
      const data = await inventoryService.list()
      setItems(data)
      setError('')
    } catch {
      setError('No se pudo cargar inventario')
    }
  }

  const loadReplenishment = async () => {
    try {
      setLoadingReplenishment(true)
      const [nextSuggestions, nextOrders] = await Promise.all([
        replenishmentService.listSuggestions(),
        replenishmentService.listPurchaseOrders().catch(() => []),
      ])
      setSuggestions(nextSuggestions)
      setPurchaseOrders(nextOrders)
    } catch {
      setError('No se pudo calcular el reabastecimiento inteligente')
    } finally {
      setLoadingReplenishment(false)
    }
  }

  useEffect(() => {
    let mounted = true
    Promise.all([
      inventoryService.list(),
      replenishmentService.listSuggestions(),
      replenishmentService.listPurchaseOrders().catch(() => []),
    ])
      .then(([inventoryData, replenishmentData, orderData]) => {
        if (mounted) {
          setItems(inventoryData)
          setSuggestions(replenishmentData)
          setPurchaseOrders(orderData)
          setError('')
        }
      })
      .catch(() => {
        if (mounted) {
          setError('No se pudo cargar inventario')
        }
      })
    return () => {
      mounted = false
    }
  }, [])

  const actionableSuggestions = useMemo(
    () => suggestions.filter((suggestion) => suggestion.cantidadSugerida > 0),
    [suggestions],
  )
  const criticalSuggestions = suggestions.filter(
    (suggestion) => suggestion.prioridad === 'critica' || suggestion.prioridad === 'alta',
  ).length
  const pendingOrders = purchaseOrders.filter(
    (order) => order.estado === 'pendiente' || order.estado === 'aprobada',
  )

  const adjustStock = async (item: InventoryItem, delta: number) => {
    try {
      const nextValue = Math.max(0, item.stockActual + delta)
      await inventoryService.update(item.id, { stockActual: nextValue })
      await productsService.update(item.productId, {
        disponible: nextValue > item.stockMinimo,
      })
      setSuccess('Stock actualizado')
      setError('')
      await loadInventory()
      await loadReplenishment()
    } catch {
      setError('No se pudo actualizar el stock')
    }
  }

  const beginEdit = (item: InventoryItem) => {
    setEditingId(item.id)
    setDraft({
      stockActual: item.stockActual,
      stockMinimo: item.stockMinimo,
    })
    setError('')
    setSuccess('')
  }

  const cancelEdit = () => {
    setEditingId(null)
    setDraft(null)
  }

  const saveEdit = async (id: string) => {
    if (!draft) return
    if (draft.stockActual < 0 || draft.stockMinimo < 0) {
      setError('Los valores de stock no pueden ser negativos')
      return
    }

    try {
      const nextStockActual = Math.floor(draft.stockActual)
      const nextStockMinimo = Math.floor(draft.stockMinimo)
      await inventoryService.update(id, {
        stockActual: nextStockActual,
        stockMinimo: nextStockMinimo,
      })
      const currentItem = items.find((item) => item.id === id)
      if (currentItem) {
        await productsService.update(currentItem.productId, {
          disponible: nextStockActual > nextStockMinimo,
        })
      }
      setSuccess('Inventario actualizado')
      setError('')
      cancelEdit()
      await loadInventory()
      await loadReplenishment()
    } catch {
      setError('No se pudo guardar el inventario')
    }
  }

  const createSuggestedPurchaseOrder = async () => {
    if (actionableSuggestions.length === 0) {
      setError('No hay productos con compra sugerida')
      return
    }

    try {
      setCreatingOrder(true)
      const order = await replenishmentService.createPurchaseOrderFromSuggestions(
        actionableSuggestions,
      )
      setSuccess(`Orden de compra ${order.folio} creada para aprobacion`)
      setError('')
      await loadReplenishment()
    } catch {
      setError('No se pudo crear la orden de compra sugerida')
    } finally {
      setCreatingOrder(false)
    }
  }

  const filteredItems = items.filter((item) =>
    item.nombre.toLowerCase().includes(query.toLowerCase()),
  )

  return (
    <section>
      <header className="page-header">
        <h1>Inventario</h1>
        <p className="muted">
          Controla existencias y deja que el sistema proponga compras antes de que falte producto.
        </p>
      </header>
      <div className="toolbar">
        <input
          placeholder="Buscar producto"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      {error && <p className="error">{error}</p>}
      {success && <p className="success">{success}</p>}

      <article className="card replenishment-card">
        <div className="replenishment-head">
          <div>
            <h2>Reabastecimiento inteligente</h2>
            <p className="muted">
              Calcula demanda semanal, cobertura y cantidad recomendada usando ventas recientes.
            </p>
          </div>
          <button
            type="button"
            className="button"
            disabled={actionableSuggestions.length === 0 || creatingOrder}
            onClick={() => void createSuggestedPurchaseOrder()}
          >
            {creatingOrder ? 'Creando orden...' : 'Crear orden sugerida'}
          </button>
        </div>

        <div className="replenishment-summary">
          <div className="mini-metric">
            <span>Productos a comprar</span>
            <strong>{actionableSuggestions.length}</strong>
          </div>
          <div className="mini-metric">
            <span>Alertas criticas/altas</span>
            <strong>{criticalSuggestions}</strong>
          </div>
          <div className="mini-metric">
            <span>Ordenes pendientes</span>
            <strong>{pendingOrders.length}</strong>
          </div>
        </div>

        {loadingReplenishment && <p className="loading-inline">Calculando sugerencias...</p>}
        {!loadingReplenishment && (
          <table className="replenishment-table">
            <thead>
              <tr>
                <th>Producto</th>
                <th>Stock</th>
                <th>Venta semanal</th>
                <th>Cobertura</th>
                <th>Compra sugerida</th>
                <th>Prioridad</th>
              </tr>
            </thead>
            <tbody>
              {suggestions.map((suggestion) => (
                <tr key={suggestion.inventoryId}>
                  <td>
                    <strong>{suggestion.nombre}</strong>
                    <br />
                    <small>{suggestion.motivo}</small>
                  </td>
                  <td>
                    {suggestion.stockActual} / min. {suggestion.stockMinimo}
                  </td>
                  <td>{suggestion.ventaSemanalPromedio}</td>
                  <td>{formatCoverage(suggestion.diasCobertura)}</td>
                  <td>
                    {suggestion.cantidadSugerida > 0 ? (
                      <strong>{suggestion.cantidadSugerida}</strong>
                    ) : (
                      'Sin compra'
                    )}
                    {suggestion.cantidadPendienteCompra > 0 && (
                      <small className="pending-purchase-note">
                        Pendiente: {suggestion.cantidadPendienteCompra}
                      </small>
                    )}
                  </td>
                  <td>
                    <span className={`priority-badge priority-${suggestion.prioridad}`}>
                      {getPriorityLabel(suggestion.prioridad)}
                    </span>
                  </td>
                </tr>
              ))}
              {suggestions.length === 0 && (
                <tr>
                  <td colSpan={6}>No hay datos suficientes para sugerir compras.</td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </article>

      {pendingOrders.length > 0 && (
        <article className="card">
          <h3>Ordenes de compra pendientes</h3>
          <table>
            <thead>
              <tr>
                <th>Folio</th>
                <th>Fecha</th>
                <th>Productos</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {pendingOrders.map((order) => (
                <tr key={order.id ?? order.folio}>
                  <td>{order.folio}</td>
                  <td>{new Date(order.fecha).toLocaleString()}</td>
                  <td>{order.items.length}</td>
                  <td>{order.estado}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </article>
      )}

      <table>
        <thead>
          <tr>
            <th>Producto</th>
            <th>Stock actual</th>
            <th>Stock minimo</th>
            <th>Ajuste</th>
          </tr>
        </thead>
        <tbody>
          {filteredItems.map((item) => {
            const isEditing = editingId === item.id && !!draft
            const lowStock = item.stockActual <= item.stockMinimo
            return (
              <tr key={item.id} className={lowStock ? 'low-stock-row' : ''}>
                <td>
                  {item.nombre}
                  {lowStock && <span className="stock-alert"> Bajo stock</span>}
                </td>
                <td>
                  {isEditing ? (
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={draft.stockActual}
                      onChange={(event) =>
                        setDraft((prev) =>
                          prev
                            ? { ...prev, stockActual: Number(event.target.value) }
                            : prev,
                        )
                      }
                    />
                  ) : (
                    item.stockActual
                  )}
                </td>
                <td>
                  {isEditing ? (
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={draft.stockMinimo}
                      onChange={(event) =>
                        setDraft((prev) =>
                          prev
                            ? { ...prev, stockMinimo: Number(event.target.value) }
                            : prev,
                        )
                      }
                    />
                  ) : (
                    item.stockMinimo
                  )}
                </td>
                <td>
                  {isEditing ? (
                    <>
                      <button
                        type="button"
                        className="link-button"
                        onClick={() => void saveEdit(item.id)}
                      >
                        Guardar
                      </button>{' '}
                      <button
                        type="button"
                        className="link-button danger"
                        onClick={cancelEdit}
                      >
                        Cancelar
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="link-button"
                        onClick={() => beginEdit(item)}
                      >
                        Editar
                      </button>{' '}
                      <button
                        type="button"
                        className="link-button"
                        onClick={() => void adjustStock(item, -1)}
                      >
                        -1
                      </button>{' '}
                      <button
                        type="button"
                        className="link-button"
                        onClick={() => void adjustStock(item, 1)}
                      >
                        +1
                      </button>{' '}
                      <button
                        type="button"
                        className="link-button"
                        onClick={() => void adjustStock(item, 10)}
                      >
                        +10
                      </button>
                    </>
                  )}
                </td>
              </tr>
            )
          })}
          {filteredItems.length === 0 && (
            <tr>
              <td colSpan={4}>No hay productos para la busqueda actual.</td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  )
}
