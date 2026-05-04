export type OrderStatus = 'activo' | 'preparacion' | 'entregado' | 'cancelado'

export interface Order {
  id: number
  mesa: string
  estado: OrderStatus
  total: number
  creadoEn: string
}
