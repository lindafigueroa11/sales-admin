export type PurchaseOrderStatus = 'pendiente' | 'aprobada' | 'recibida' | 'cancelada'

export interface ReplenishmentSuggestion {
  productId: string
  inventoryId: string
  nombre: string
  stockActual: number
  stockMinimo: number
  vendidoPeriodo: number
  ventaSemanalPromedio: number
  diasCobertura: number | null
  cantidadPendienteCompra: number
  cantidadSugerida: number
  prioridad: 'critica' | 'alta' | 'media' | 'normal'
  motivo: string
}

export interface PurchaseOrderItem {
  productId: string
  nombre: string
  cantidad: number
  stockActual: number
  stockMinimo: number
  ventaSemanalPromedio: number
}

export interface PurchaseOrder {
  id?: string
  folio: string
  fecha: string
  estado: PurchaseOrderStatus
  origen: 'reabastecimiento-inteligente' | 'manual'
  notas: string
  items: PurchaseOrderItem[]
}
