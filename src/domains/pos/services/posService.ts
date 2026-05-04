import { apiClient } from '@/infrastructure/http/apiClient'
import type { PosPoint } from '@/domains/pos/types'

export const posService = {
  list: () => apiClient.get<PosPoint[]>('/posPoints'),
  update: (id: string, payload: Partial<Omit<PosPoint, 'id'>>) =>
    apiClient.patch<PosPoint>(`/posPoints/${id}`, payload),
}
