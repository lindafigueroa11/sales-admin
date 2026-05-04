import { apiClient } from '@/infrastructure/http/apiClient'
import type { Sale } from '@/domains/sales/types'

function generateRandomTicketId(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let result = ''
  for (let i = 0; i < 10; i += 1) {
    const randomIdx = Math.floor(Math.random() * chars.length)
    result += chars[randomIdx]
  }
  return result
}

async function generateUniqueTicketId(): Promise<string> {
  const sales = await apiClient.get<Sale[]>('/sales')
  const usedIds = new Set(sales.map((sale) => String(sale.id ?? '')))
  let candidate = generateRandomTicketId()
  while (usedIds.has(candidate)) {
    candidate = generateRandomTicketId()
  }
  return candidate
}

export const salesService = {
  listSales: () => apiClient.get<Sale[]>('/sales'),
  createSale: async (payload: Omit<Sale, 'id'>) => {
    const id = await generateUniqueTicketId()
    return apiClient.post<Sale>('/sales', { ...payload, id })
  },
}
