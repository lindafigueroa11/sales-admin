import { apiClient } from '@/infrastructure/http/apiClient'
import type { Customer } from '@/domains/customers/types'

export const customersService = {
  list: () => apiClient.get<Customer[]>('/customers'),
  create: (payload: Omit<Customer, 'id'>) => apiClient.post<Customer>('/customers', payload),
  update: (id: string, payload: Partial<Omit<Customer, 'id'>>) =>
    apiClient.patch<Customer>(`/customers/${id}`, payload),
  remove: (id: string) => apiClient.delete(`/customers/${id}`),
}
