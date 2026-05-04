import { apiClient } from '@/infrastructure/http/apiClient'
import type { Settings } from '@/domains/settings/types'

export const settingsService = {
  get: () => apiClient.get<Settings>('/settings'),
  update: (payload: Partial<Settings>) => apiClient.patch<Settings>('/settings', payload),
}
