import { useEffect, useState } from 'react'
import { inventoryService } from '@/domains/inventory/services/inventoryService'
import type { InventoryItem } from '@/domains/inventory/types'
import { productsService } from '@/domains/products/services/productsService'

export function InventoryScreen() {
  const [items, setItems] = useState<InventoryItem[]>([])
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [query, setQuery] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [draft, setDraft] = useState<Pick<InventoryItem, 'stockActual' | 'stockMinimo'> | null>(
    null,
  )

  const loadInventory = async () => {
    try {
      const data = await inventoryService.list()
      setItems(data)
      setError('')
    } catch {
      setError('No se pudo cargar inventario')
    }
  }

  useEffect(() => {
    let mounted = true
    inventoryService
      .list()
      .then((data) => {
        if (mounted) {
          setItems(data)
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

  const saveEdit = async (id: number) => {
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
    } catch {
      setError('No se pudo guardar el inventario')
    }
  }

  const filteredItems = items.filter((item) =>
    item.nombre.toLowerCase().includes(query.toLowerCase()),
  )

  return (
    <section>
      <h1>Inventario</h1>
      <div className="toolbar">
        <input
          placeholder="Buscar producto"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      {error && <p className="error">{error}</p>}
      {success && <p className="success">{success}</p>}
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
