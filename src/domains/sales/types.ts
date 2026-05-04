export interface SaleItem {
  productId: string | number
  nombre: string
  cantidad: number
  precioUnitario: number
  subtotal: number
}

export interface Sale {
  id?: string
  fecha: string
  puntoVentaId?: string
  puntoVentaNombre?: string
  metodoPago: 'efectivo' | 'tarjeta' | 'transferencia'
  total: number
  items: SaleItem[]
}

export interface DashboardMetrics {
  ventasHoy: number
  ticketsHoy: number
  ticketPromedio: number
  topProductos: Array<{ nombre: string; cantidad: number }>
}
