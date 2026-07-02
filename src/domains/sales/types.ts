export interface SaleItem {
  productId: string | number
  nombre: string
  cantidad: number
  precioUnitario: number
  subtotal: number
}

export interface Sale {
  id?: string
  folio?: string
  fecha: string
  puntoVentaId?: string
  puntoVentaNombre?: string
  cajeroNombre?: string
  clienteNombre?: string
  estado?: 'completed' | 'cancelled' | 'refunded'
  metodoPago: 'efectivo' | 'tarjeta' | 'transferencia'
  subtotal?: number
  impuestos?: number
  total: number
  items: SaleItem[]
}

export interface DashboardMetrics {
  ventasHoy: number
  ticketsHoy: number
  ticketPromedio: number
  topProductos: Array<{ nombre: string; cantidad: number }>
}
