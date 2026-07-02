import { useEffect, useState, type FormEvent } from 'react'
import { ordersService } from '@/domains/orders/services/ordersService'
import type { Order } from '@/domains/orders/types'

const orderStatuses: Order['estado'][] = [
  'activo',
  'preparacion',
  'entregado',
  'cancelado',
]
const newOrderInitialState: Omit<Order, 'id' | 'creadoEn'> = {
  mesa: '',
  total: 0,
  estado: 'activo',
}

export function OrdersScreen() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [query, setQuery] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [draft, setDraft] = useState<Pick<Order, 'mesa' | 'total' | 'estado'> | null>(
    null,
  )
  const [newOrder, setNewOrder] = useState(newOrderInitialState)

  const loadOrders = async () => {
    try {
      setLoading(true)
      setError('')
      const data = await ordersService.list()
      setOrders(data)
    } catch {
      setError('No se pudieron cargar los pedidos')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let mounted = true
    ordersService
      .list()
      .then((data) => {
        if (mounted) {
          setOrders(data)
          setError('')
          setLoading(false)
        }
      })
      .catch(() => {
        if (mounted) {
          setError('No se pudieron cargar los pedidos')
          setLoading(false)
        }
      })
    return () => {
      mounted = false
    }
  }, [])

  const beginEdit = (order: Order) => {
    setEditingId(order.id)
    setDraft({
      mesa: order.mesa,
      total: order.total,
      estado: order.estado,
    })
    setError('')
    setSuccess('')
  }

  const cancelEdit = () => {
    setEditingId(null)
    setDraft(null)
  }

  const saveEdit = async (id: number) => {
    if (!draft) return
    if (!draft.mesa.trim()) {
      setError('La mesa es obligatoria')
      return
    }
    if (draft.total < 0) {
      setError('El total no puede ser negativo')
      return
    }

    try {
      await ordersService.update(id, {
        mesa: draft.mesa.trim(),
        total: Number(draft.total),
        estado: draft.estado,
      })
      setSuccess('Pedido actualizado')
      setError('')
      cancelEdit()
      await loadOrders()
    } catch {
      setError('No se pudo guardar el pedido')
    }
  }

  const updateStatus = async (id: number, estado: Order['estado']) => {
    try {
      await ordersService.updateStatus(id, estado)
      setSuccess('Estado actualizado')
      setError('')
      await loadOrders()
    } catch {
      setError('No se pudo actualizar el estado del pedido')
    }
  }

  const createOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!newOrder.mesa.trim()) {
      setError('La mesa es obligatoria')
      return
    }
    if (newOrder.total < 0) {
      setError('El total no puede ser negativo')
      return
    }

    try {
      await ordersService.create({
        mesa: newOrder.mesa.trim(),
        total: Number(newOrder.total),
        estado: newOrder.estado,
        creadoEn: new Date().toISOString(),
      })
      setSuccess('Pedido creado')
      setError('')
      setNewOrder(newOrderInitialState)
      await loadOrders()
    } catch {
      setError('No se pudo crear el pedido')
    }
  }

  const filteredOrders = orders.filter((order) =>
    `${order.mesa} ${order.estado}`.toLowerCase().includes(query.toLowerCase()),
  )

  return (
    <section>
      <header className="page-header">
        <h1>Pedidos</h1>
        <p className="muted">Supervisa estados y ajusta pedidos activos en segundos.</p>
      </header>
      <form className="form card" onSubmit={createOrder}>
        <h3>Nuevo pedido</h3>
        <label>
          Mesa
          <input
            value={newOrder.mesa}
            onChange={(event) =>
              setNewOrder((prev) => ({ ...prev, mesa: event.target.value }))
            }
            required
          />
        </label>
        <label>
          Total
          <input
            type="number"
            min="0"
            step="0.01"
            value={newOrder.total}
            onChange={(event) =>
              setNewOrder((prev) => ({ ...prev, total: Number(event.target.value) }))
            }
            required
          />
        </label>
        <label>
          Estado
          <select
            value={newOrder.estado}
            onChange={(event) =>
              setNewOrder((prev) => ({
                ...prev,
                estado: event.target.value as Order['estado'],
              }))
            }
          >
            {orderStatuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="button">
          Crear pedido
        </button>
      </form>
      <div className="toolbar">
        <input
          placeholder="Buscar por mesa o estado"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      {loading && <p className="card loading-inline">Cargando pedidos...</p>}
      {error && <p className="error">{error}</p>}
      {success && <p className="success">{success}</p>}
      {!loading && (
        <table>
          <thead>
            <tr>
              <th>Mesa</th>
              <th>Total</th>
              <th>Estado</th>
              <th>Accion</th>
            </tr>
          </thead>
          <tbody>
            {filteredOrders.map((order) => {
              const isEditing = editingId === order.id && !!draft
              return (
                <tr key={order.id}>
                  <td>
                    {isEditing ? (
                      <input
                        value={draft.mesa}
                        onChange={(event) =>
                          setDraft((prev) =>
                            prev ? { ...prev, mesa: event.target.value } : prev,
                          )
                        }
                      />
                    ) : (
                      order.mesa
                    )}
                  </td>
                  <td>
                    {isEditing ? (
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={draft.total}
                        onChange={(event) =>
                          setDraft((prev) =>
                            prev
                              ? { ...prev, total: Number(event.target.value) }
                              : prev,
                          )
                        }
                      />
                    ) : (
                      `$${order.total.toFixed(2)}`
                    )}
                  </td>
                  <td>
                    {isEditing ? (
                      <select
                        value={draft.estado}
                        onChange={(event) =>
                          setDraft((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  estado: event.target.value as Order['estado'],
                                }
                              : prev,
                          )
                        }
                      >
                        {orderStatuses.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    ) : (
                      order.estado
                    )}
                  </td>
                  <td>
                    {isEditing ? (
                      <>
                        <button
                          type="button"
                          className="link-button"
                          onClick={() => void saveEdit(order.id)}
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
                          onClick={() => beginEdit(order)}
                        >
                          Editar
                        </button>{' '}
                        <select
                          value={order.estado}
                          onChange={(event) =>
                            void updateStatus(
                              order.id,
                              event.target.value as Order['estado'],
                            )
                          }
                        >
                          {orderStatuses.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>
                      </>
                    )}
                  </td>
                </tr>
              )
            })}
            {filteredOrders.length === 0 && (
              <tr>
                <td colSpan={4}>No hay pedidos para la busqueda actual.</td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </section>
  )
}
