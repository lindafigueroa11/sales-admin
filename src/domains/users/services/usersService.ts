import { apiClient } from '@/infrastructure/http/apiClient'
import type { AppUser } from '@/domains/auth/types'

export const usersService = {
  list: () => apiClient.get<AppUser[]>('/users'),
  create: (payload: Omit<AppUser, 'id'>) => apiClient.post<AppUser>('/users', payload),
  update: (id: string, payload: Partial<Omit<AppUser, 'id'>>) =>
    apiClient.patch<AppUser>(`/users/${id}`, payload),
  remove: (id: string) => apiClient.delete(`/users/${id}`),
}
