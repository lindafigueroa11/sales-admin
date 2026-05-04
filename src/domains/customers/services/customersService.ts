import { apiClient } from '@/infrastructure/http/apiClient'
import type { Customer } from '@/domains/customers/types'

export const customersService = {
  list: () => apiClient.get<Customer[]>('/customers'),
  create: (payload: Omit<Customer, 'id'>) => apiClient.post<Customer>('/customers', payload),
  update: (id: number, payload: Partial<Omit<Customer, 'id'>>) =>
    apiClient.patch<Customer>(`/customers/${id}`, payload),
  remove: (id: number) => apiClient.delete(`/customers/${id}`),
}
