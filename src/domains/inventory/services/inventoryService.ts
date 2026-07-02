import { apiClient } from '@/infrastructure/http/apiClient'
import type {
  InventoryItem,
  InventoryMovement,
} from '@/domains/inventory/types'

export const inventoryService = {
  list: () => apiClient.get<InventoryItem[]>('/inventory'),
  update: (id: string, payload: Partial<InventoryItem> & { motivo?: string }) =>
    apiClient.patch<InventoryItem>(`/inventory/${id}`, payload),
  listMovements: () => apiClient.get<InventoryMovement[]>('/inventory/movements'),
}
