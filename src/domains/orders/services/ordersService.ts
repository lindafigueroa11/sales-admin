import { apiClient } from '@/infrastructure/http/apiClient'
import type { Order } from '@/domains/orders/types'

export const ordersService = {
  list: () => apiClient.get<Order[]>('/orders'),
  create: (payload: Omit<Order, 'id'>) => apiClient.post<Order>('/orders', payload),
  update: (id: number, payload: Partial<Omit<Order, 'id'>>) =>
    apiClient.patch<Order>(`/orders/${id}`, payload),
  updateStatus: (id: number, estado: Order['estado']) =>
    apiClient.patch<Order>(`/orders/${id}`, { estado }),
}
