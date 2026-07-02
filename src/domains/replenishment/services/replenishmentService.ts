import { apiClient } from '@/infrastructure/http/apiClient'
import type { InventoryItem } from '@/domains/inventory/types'
import type { Sale } from '@/domains/sales/types'
import type {
  PurchaseOrder,
  ReplenishmentSuggestion,
} from '@/domains/replenishment/types'

const LOOKBACK_DAYS = 30
const TARGET_COVERAGE_DAYS = 14
const LEAD_TIME_DAYS = 7

const priorityWeight: Record<ReplenishmentSuggestion['prioridad'], number> = {
  critica: 0,
  alta: 1,
  media: 2,
  normal: 3,
}

function toProductKey(productId: string | number) {
  return String(productId)
}

function getSaleDate(sale: Sale) {
  const date = new Date(sale.fecha)
  return Number.isNaN(date.getTime()) ? null : date
}

function getAnalysisWindow(sales: Sale[]) {
  const dates = sales.map(getSaleDate).filter((date): date is Date => !!date)
  if (dates.length === 0) {
    return { salesInWindow: [] as Sale[], observedDays: LOOKBACK_DAYS }
  }

  const latestTime = Math.max(...dates.map((date) => date.getTime()))
  const windowStart = latestTime - LOOKBACK_DAYS * 24 * 60 * 60 * 1000
  const salesInWindow = sales.filter((sale) => {
    const date = getSaleDate(sale)
    return date ? date.getTime() >= windowStart && date.getTime() <= latestTime : false
  })
  const windowDates = salesInWindow
    .map(getSaleDate)
    .filter((date): date is Date => !!date)
    .map((date) => date.getTime())
  const oldestTime = windowDates.length > 0 ? Math.min(...windowDates) : latestTime
  const observedDays = Math.max(
    1,
    Math.ceil((latestTime - oldestTime) / (24 * 60 * 60 * 1000)) + 1,
  )

  return { salesInWindow, observedDays: Math.min(LOOKBACK_DAYS, observedDays) }
}

function getPendingQuantityByProduct(purchaseOrders: PurchaseOrder[]) {
  const pendingByProduct = new Map<string, number>()
  purchaseOrders
    .filter((order) => order.estado === 'pendiente' || order.estado === 'aprobada')
    .forEach((order) => {
      order.items.forEach((item) => {
        const productId = toProductKey(item.productId)
        pendingByProduct.set(
          productId,
          (pendingByProduct.get(productId) ?? 0) + item.cantidad,
        )
      })
    })
  return pendingByProduct
}

function buildSuggestion(
  item: InventoryItem,
  soldQuantity: number,
  observedDays: number,
  pendingQuantity: number,
): ReplenishmentSuggestion {
  const dailyAverage = soldQuantity / observedDays
  const weeklyAverage = dailyAverage * 7
  const targetStock = Math.max(
    item.stockMinimo * 2,
    Math.ceil(item.stockMinimo + dailyAverage * TARGET_COVERAGE_DAYS),
  )
  const rawSuggestion = Math.max(0, targetStock - item.stockActual)
  const suggestedQuantity = Math.max(0, rawSuggestion - pendingQuantity)
  const coverageDays =
    dailyAverage > 0 ? Number((item.stockActual / dailyAverage).toFixed(1)) : null

  let prioridad: ReplenishmentSuggestion['prioridad'] = 'normal'
  if (item.stockActual <= item.stockMinimo || (coverageDays !== null && coverageDays <= 3)) {
    prioridad = 'critica'
  } else if (coverageDays !== null && coverageDays <= LEAD_TIME_DAYS) {
    prioridad = 'alta'
  } else if (suggestedQuantity > 0) {
    prioridad = 'media'
  }

  const motivo =
    suggestedQuantity > 0
      ? `Comprar ${suggestedQuantity} unidades. Se venden ${weeklyAverage.toFixed(
          1,
        )} por semana y quedan ${item.stockActual}.`
      : pendingQuantity > 0
        ? `Ya hay ${pendingQuantity} unidades pendientes de compra.`
        : 'Stock suficiente para la demanda observada.'

  return {
    productId: item.productId,
    inventoryId: item.id,
    nombre: item.nombre,
    stockActual: item.stockActual,
    stockMinimo: item.stockMinimo,
    vendidoPeriodo: soldQuantity,
    ventaSemanalPromedio: Number(weeklyAverage.toFixed(1)),
    diasCobertura: coverageDays,
    cantidadPendienteCompra: pendingQuantity,
    cantidadSugerida: suggestedQuantity,
    prioridad,
    motivo,
  }
}

export const replenishmentService = {
  listPurchaseOrders: () => apiClient.get<PurchaseOrder[]>('/purchaseOrders'),

  async listSuggestions() {
    const [inventory, sales, purchaseOrders] = await Promise.all([
      apiClient.get<InventoryItem[]>('/inventory'),
      apiClient.get<Sale[]>('/sales'),
      apiClient.get<PurchaseOrder[]>('/purchaseOrders').catch(() => []),
    ])

    const { salesInWindow, observedDays } = getAnalysisWindow(sales)
    const soldByProduct = new Map<string, number>()
    salesInWindow.forEach((sale) => {
      sale.items.forEach((saleItem) => {
        const productId = toProductKey(saleItem.productId)
        soldByProduct.set(
          productId,
          (soldByProduct.get(productId) ?? 0) + saleItem.cantidad,
        )
      })
    })

    const pendingByProduct = getPendingQuantityByProduct(purchaseOrders)

    return inventory
      .map((item) =>
        buildSuggestion(
          item,
          soldByProduct.get(toProductKey(item.productId)) ?? 0,
          observedDays,
          pendingByProduct.get(toProductKey(item.productId)) ?? 0,
        ),
      )
      .sort((a, b) => {
        const priorityDiff = priorityWeight[a.prioridad] - priorityWeight[b.prioridad]
        if (priorityDiff !== 0) return priorityDiff
        return b.cantidadSugerida - a.cantidadSugerida
      })
  },

  createPurchaseOrderFromSuggestions(suggestions: ReplenishmentSuggestion[]) {
    const actionable = suggestions.filter((suggestion) => suggestion.cantidadSugerida > 0)
    const now = new Date()
    const order: PurchaseOrder = {
      id: `po-${now.getTime()}`,
      folio: `OC-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
        now.getDate(),
      ).padStart(2, '0')}-${String(now.getTime()).slice(-5)}`,
      fecha: now.toISOString(),
      estado: 'pendiente',
      origen: 'reabastecimiento-inteligente',
      notas:
        'Orden generada automaticamente con base en ventas recientes, stock minimo y cobertura objetivo.',
      items: actionable.map((suggestion) => ({
        productId: suggestion.productId,
        nombre: suggestion.nombre,
        cantidad: suggestion.cantidadSugerida,
        stockActual: suggestion.stockActual,
        stockMinimo: suggestion.stockMinimo,
        ventaSemanalPromedio: suggestion.ventaSemanalPromedio,
      })),
    }

    return apiClient.post<PurchaseOrder>('/purchaseOrders', order)
  },
}
