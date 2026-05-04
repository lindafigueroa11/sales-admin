import { apiClient } from '@/infrastructure/http/apiClient'
import type { InventoryItem } from '@/domains/inventory/types'

export const inventoryService = {
  list: () => apiClient.get<InventoryItem[]>('/inventory'),
  update: (id: number, payload: Partial<InventoryItem>) =>
    apiClient.patch<InventoryItem>(`/inventory/${id}`, payload),
}
