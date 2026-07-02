import { useEffect, useMemo, useState } from 'react'
import { inventoryService } from '@/domains/inventory/services/inventoryService'
import type { InventoryItem } from '@/domains/inventory/types'
import { posService } from '@/domains/pos/services/posService'
import type { PosPoint } from '@/domains/pos/types'
import { productsService } from '@/domains/products/services/productsService'
import type { Product } from '@/domains/products/types'
import { salesService } from '@/domains/sales/services/salesService'
import type { SaleItem } from '@/domains/sales/types'

export function PointOfSaleScreen() {
  const [isCheckoutOverlayOpen, setIsCheckoutOverlayOpen] = useState(false)
  const [products, setProducts] = useState<Product[]>([])
  const [cart, setCart] = useState<SaleItem[]>([])
  const [activePosPoints, setActivePosPoints] = useState<PosPoint[]>([])
  const [selectedPosPointId, setSelectedPosPointId] = useState('')
  const [query, setQuery] = useState('')
  const [inventoryByProductId, setInventoryByProductId] = useState<
    Record<string, InventoryItem>
  >({})
  const [quantityByProductId, setQuantityByProductId] = useState<Record<string, number>>(
    {},
  )
  const [metodoPago, setMetodoPago] = useState<'efectivo' | 'tarjeta' | 'transferencia'>(
    'efectivo',
  )
  const [montoRecibido, setMontoRecibido] = useState<number>(0)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const getProductKey = (productId: string | number) => String(productId)

  const loadProducts = async () => {
    try {
      setLoading(true)
      const [productsData, inventoryData, posPoints] = await Promise.all([
        productsService.list(),
        inventoryService.list(),
        posService.list(),
      ])
      const nextInventoryByProductId: Record<string, InventoryItem> = {}
      inventoryData.forEach((item) => {
        nextInventoryByProductId[String(item.productId)] = item
      })

      setInventoryByProductId(nextInventoryByProductId)
      const activePoints = posPoints.filter((point) => point.activo)
      setActivePosPoints(activePoints)
      setSelectedPosPointId((prev) => {
        if (activePoints.some((point) => point.id === prev)) return prev
        return activePoints[0]?.id ?? ''
      })
      setProducts(
        productsData.filter(
          (product) =>
            product.disponible &&
            (nextInventoryByProductId[getProductKey(product.id)]?.stockActual ?? 0) > 0,
        ),
      )
      setError('')
    } catch {
      setError('No se pudieron cargar los productos')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let mounted = true
    Promise.all([
      productsService.list(),
      inventoryService.list(),
      posService.list(),
    ])
      .then(([productsData, inventoryData, posPoints]) => {
        if (mounted) {
          const nextInventoryByProductId: Record<string, InventoryItem> = {}
          inventoryData.forEach((item) => {
            nextInventoryByProductId[String(item.productId)] = item
          })

          setInventoryByProductId(nextInventoryByProductId)
          const activePoints = posPoints.filter((point) => point.activo)
          setActivePosPoints(activePoints)
          setSelectedPosPointId((prev) => {
            if (activePoints.some((point) => point.id === prev)) return prev
            return activePoints[0]?.id ?? ''
          })
          setProducts(
            productsData.filter(
              (product) =>
                product.disponible &&
                (nextInventoryByProductId[getProductKey(product.id)]?.stockActual ??
                  0) > 0,
            ),
          )
          setError('')
          setLoading(false)
        }
      })
      .catch(() => {
        if (mounted) {
          setError('No se pudieron cargar los productos')
          setLoading(false)
        }
      })

    return () => {
      mounted = false
    }
  }, [])

  const total = useMemo(
    () => cart.reduce((acc, item) => acc + item.subtotal, 0),
    [cart],
  )
  const filteredProducts = useMemo(
    () =>
      products.filter((product) =>
        `${product.nombre} ${product.categoria}`
          .toLowerCase()
          .includes(query.toLowerCase()),
      ),
    [products, query],
  )
  const cambio = useMemo(() => montoRecibido - total, [montoRecibido, total])

  const getInCartQuantity = (productId: string | number) => {
    const key = String(productId)
    return cart.find((item) => String(item.productId) === key)?.cantidad ?? 0
  }

  const adjustSelectedQuantity = (
    productId: string,
    delta: number,
    maxAvailable: number,
  ) => {
    setQuantityByProductId((prev) => {
      const current = prev[productId] ?? 1
      const next = Math.max(1, Math.min(maxAvailable, current + delta))
      return { ...prev, [productId]: next }
    })
  }

  const addProduct = (product: Product, quantity: number) => {
    if (!Number.isFinite(quantity) || quantity <= 0) {
      setError('La cantidad debe ser mayor a 0')
      return
    }

    const units = Math.floor(quantity)
    const stockActual = inventoryByProductId[getProductKey(product.id)]?.stockActual ?? 0
    const availableToAdd = stockActual - getInCartQuantity(product.id)
    if (units > availableToAdd) {
      setError(`Solo hay ${availableToAdd} unidades disponibles de ${product.nombre}`)
      return
    }

    setMessage('')
    setError('')
    setCart((prev) => {
      const existing = prev.find((item) => item.productId === product.id)
      if (existing) {
        return prev.map((item) =>
          item.productId === product.id
            ? {
                ...item,
                cantidad: item.cantidad + units,
                subtotal: (item.cantidad + units) * item.precioUnitario,
              }
            : item,
        )
      }

      return [
        ...prev,
        {
          productId: product.id,
          nombre: product.nombre,
          cantidad: units,
          precioUnitario: product.precio,
          subtotal: units * product.precio,
        },
      ]
    })
    setQuantityByProductId((prev) => ({ ...prev, [product.id]: 1 }))
  }

  const removeProduct = (productId: string | number) => {
    const key = String(productId)
    setCart((prev) => prev.filter((item) => String(item.productId) !== key))
  }

  const incrementCartItem = (productId: string | number) => {
    const key = String(productId)
    const stockActual = inventoryByProductId[key]?.stockActual ?? 0
    setError('')
    setCart((prev) =>
      prev.map((item) => {
        if (String(item.productId) !== key) return item
        if (item.cantidad >= stockActual) {
          setError(`No hay mas stock disponible para ${item.nombre}`)
          return item
        }
        const nextCantidad = item.cantidad + 1
        return {
          ...item,
          cantidad: nextCantidad,
          subtotal: nextCantidad * item.precioUnitario,
        }
      }),
    )
  }

  const decrementCartItem = (productId: string | number) => {
    const key = String(productId)
    setCart((prev) =>
      prev
        .map((item) => {
          if (String(item.productId) !== key) return item
          const nextCantidad = item.cantidad - 1
          return {
            ...item,
            cantidad: nextCantidad,
            subtotal: nextCantidad * item.precioUnitario,
          }
        })
        .filter((item) => item.cantidad > 0),
    )
  }

  const checkout = async () => {
    if (cart.length === 0) {
      setError('Agrega al menos un producto')
      return
    }
    if (!selectedPosPointId) {
      setError('Selecciona un punto de venta activo')
      return
    }
    if (metodoPago === 'efectivo' && montoRecibido < total) {
      setError('El monto recibido en efectivo es insuficiente')
      return
    }

    try {
      setError('')
      const inventory = await inventoryService.list()
      const posPoints = await posService.list()
      const selectedPosPoint = posPoints.find(
        (point) => point.id === selectedPosPointId && point.activo,
      )
      if (!selectedPosPoint) {
        throw new Error('El punto de venta seleccionado ya no esta activo')
      }
      const inventoryByProductId = new Map<string, InventoryItem>()
      inventory.forEach((item) => {
        inventoryByProductId.set(String(item.productId), item)
      })

      const computedUpdates = cart.map((item) => {
        const stockItem = inventoryByProductId.get(String(item.productId))
        if (!stockItem) {
          throw new Error(`No existe inventario para ${item.nombre}`)
        }
        if (item.cantidad > stockItem.stockActual) {
          throw new Error(`Stock insuficiente para ${item.nombre}`)
        }

        const nextStock = stockItem.stockActual - item.cantidad
        return {
          item,
          inventoryId: stockItem.id,
          productId: stockItem.productId,
          nextStock,
          stockMinimo: stockItem.stockMinimo,
        }
      })

      await salesService.createSale({
        fecha: new Date().toISOString(),
        puntoVentaId: selectedPosPoint.id,
        puntoVentaNombre: selectedPosPoint.nombre,
        metodoPago,
        total,
        items: cart,
      })

      await Promise.all(
        computedUpdates.map((update) =>
          inventoryService.update(update.inventoryId, {
            stockActual: update.nextStock,
          }),
        ),
      )
      await Promise.all(
        computedUpdates.map((update) =>
          productsService.update(update.productId, {
            disponible: update.nextStock > update.stockMinimo,
          }),
        ),
      )
      await posService.update(selectedPosPoint.id, {
        totalGenerado: selectedPosPoint.totalGenerado + total,
      })

      setCart([])
      setQuantityByProductId({})
      setMontoRecibido(0)
      setIsCheckoutOverlayOpen(false)
      setMessage('Venta registrada correctamente')
      await loadProducts()
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message)
      } else {
        setError('No se pudo registrar la venta o no hay stock suficiente')
      }
    }
  }

  return (
    <section className="pos-page">
      <header className="page-header">
        <h1>Punto de venta</h1>
        <p className="muted">Selecciona productos, arma el ticket y confirma el cobro.</p>
      </header>
      {loading && <p className="card loading-inline">Cargando productos...</p>}
      {error && <p className="error">{error}</p>}
      {message && <p className="success">{message}</p>}

      <div className={`split ${isCheckoutOverlayOpen ? 'pos-disabled-content' : ''}`}>
        <article className="card pos-products-panel">
          <div className="toolbar pos-products-toolbar">
            <div className="search-input-wrap">
              <span className="search-input-icon">🔍</span>
              <input
                type="text"
                placeholder="Buscar producto por nombre o categoria"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>
            <button
              type="button"
              className="button pos-continue-button"
              onClick={() => {
                if (cart.length === 0) {
                  setError('Agrega productos antes de continuar al cobro')
                  return
                }
                setError('')
                setIsCheckoutOverlayOpen(true)
              }}
            >
              Continuar
            </button>
          </div>
          <div className="pos-products-list">
            {filteredProducts.map((product) => {
              const stockActual =
                inventoryByProductId[getProductKey(product.id)]?.stockActual ?? 0
              const inCart = getInCartQuantity(product.id)
              const availableToAdd = Math.max(0, stockActual - inCart)

              return (
                <div className="product-card" key={product.id}>
                  <div className="product-header-row">
                    <p className="product-name-price">
                      <span className="product-name">{product.nombre}</span>{' '}
                      <span className="product-price">${product.precio.toFixed(2)}</span>
                    </p>
                    <div className="row pos-product-controls">
                      <div className="qty-inline-controls">
                        <button
                          type="button"
                          className="icon-button pos-qty-button"
                          onClick={() =>
                            adjustSelectedQuantity(
                              product.id,
                              -1,
                              Math.max(1, availableToAdd),
                            )
                          }
                        >
                          -
                        </button>
                        <input
                          type="number"
                          min="1"
                          max={Math.max(1, availableToAdd)}
                          step="1"
                          value={quantityByProductId[product.id] ?? 1}
                          onChange={(event) =>
                            setQuantityByProductId((prev) => ({
                              ...prev,
                              [product.id]: Math.max(
                                1,
                                Math.min(
                                  Math.max(1, availableToAdd),
                                  Number(event.target.value),
                                ),
                              ),
                            }))
                          }
                        />
                        <button
                          type="button"
                          className="icon-button pos-qty-button"
                          onClick={() =>
                            adjustSelectedQuantity(
                              product.id,
                              1,
                              Math.max(1, availableToAdd),
                            )
                          }
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        className="button secondary"
                        disabled={availableToAdd <= 0}
                        onClick={() =>
                          addProduct(product, quantityByProductId[product.id] ?? 1)
                        }
                      >
                        {availableToAdd > 0 ? 'Agregar' : 'Sin stock'}
                      </button>
                    </div>
                  </div>
                  <small className="stock-info">
                    Disponible: {availableToAdd}
                  </small>
                </div>
              )
            })}
            {filteredProducts.length === 0 && (
              <p className="warning">No hay productos que coincidan con la busqueda.</p>
            )}
          </div>
        </article>

        {cart.length > 0 && (
          <article className="card ticket-card">
            <h3>Ticket actual</h3>
            <ul className="list-clean">
              {cart.map((item) => (
                <li key={item.productId}>
                  {item.nombre}{' '}
                  <button
                    type="button"
                    className="icon-button"
                    onClick={() => decrementCartItem(item.productId)}
                  >
                    -
                  </button>{' '}
                  x{item.cantidad}{' '}
                  <button
                    type="button"
                    className="icon-button"
                    onClick={() => incrementCartItem(item.productId)}
                  >
                    +
                  </button>{' '}
                  - ${item.subtotal.toFixed(2)}{' '}
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => removeProduct(item.productId)}
                  >
                    Quitar
                  </button>
                </li>
              ))}
            </ul>
            <p>
              <strong>Total parcial:</strong> ${total.toFixed(2)}
            </p>
            <p className="warning">
              Presiona "Continuar" para abrir el cobro.
            </p>
          </article>
        )}
      </div>

      {isCheckoutOverlayOpen && (
        <div className="pos-checkout-overlay">
          <article className="card pos-checkout-card">
            <div className="pos-overlay-header">
              <h3>Cobro</h3>
              <button
                type="button"
                className="close-overlay-button"
                onClick={() => setIsCheckoutOverlayOpen(false)}
                aria-label="Cerrar cobro"
              >
                ✕
              </button>
            </div>
          {cart.length === 0 && <p>No hay productos en el ticket. Regresa al paso 1.</p>}
          {cart.length > 0 && (
            <ul className="list-clean">
              {cart.map((item) => (
                <li key={item.productId}>
                  {item.nombre} x{item.cantidad} - ${item.subtotal.toFixed(2)}
                </li>
              ))}
            </ul>
          )}
          <div className="row">
            <label htmlFor="puntoVenta">Punto de venta</label>
            <select
              id="puntoVenta"
              value={selectedPosPointId}
              onChange={(e) => setSelectedPosPointId(e.target.value)}
            >
              {activePosPoints.map((point) => (
                <option key={point.id} value={point.id}>
                  {point.nombre}
                </option>
              ))}
            </select>
          </div>
          {activePosPoints.length === 0 && (
            <p className="warning">No hay puntos de venta activos.</p>
          )}
          <div className="row">
            <label htmlFor="metodoPago">Metodo de pago</label>
            <select
              id="metodoPago"
              value={metodoPago}
              onChange={(e) => {
                const nextMethod = e.target.value as
                  | 'efectivo'
                  | 'tarjeta'
                  | 'transferencia'
                setMetodoPago(nextMethod)
                if (nextMethod !== 'efectivo') {
                  setMontoRecibido(0)
                }
              }}
            >
              <option value="efectivo">Efectivo</option>
              <option value="tarjeta">Tarjeta</option>
              <option value="transferencia">Transferencia</option>
            </select>
          </div>
          {metodoPago === 'efectivo' && (
            <>
              <div className="row">
                <label htmlFor="montoRecibido">Pago del cliente</label>
                <input
                  id="montoRecibido"
                  type="number"
                  min="0"
                  step="0.01"
                  value={montoRecibido}
                  onChange={(e) => setMontoRecibido(Number(e.target.value))}
                />
              </div>
              <p className={cambio >= 0 ? 'success' : 'error'}>
                <strong>Cambio:</strong>{' '}
                {cambio >= 0
                  ? `$${cambio.toFixed(2)}`
                  : `Faltan $${Math.abs(cambio).toFixed(2)}`}
              </p>
            </>
          )}
          <p>
            <strong>Total:</strong> ${total.toFixed(2)}
          </p>
          <div className="row pos-overlay-actions">
            <button
              type="button"
              className="button"
              onClick={checkout}
              disabled={cart.length === 0}
            >
              Confirmar cobro
            </button>
          </div>
          </article>
        </div>
      )}
    </section>
  )
}
