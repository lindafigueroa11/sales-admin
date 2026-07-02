import { apiClient } from '@/infrastructure/http/apiClient'
import type { Product } from '@/domains/products/types'

export const productsService = {
  list: () => apiClient.get<Product[]>('/products'),
  create: (payload: Omit<Product, 'id'>) => apiClient.post<Product>('/products', payload),
  update: (id: string, payload: Partial<Omit<Product, 'id'>>) =>
    apiClient.patch<Product>(`/products/${id}`, payload),
  remove: (id: string) => apiClient.delete(`/products/${id}`),
}
