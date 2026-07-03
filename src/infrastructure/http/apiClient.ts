import mockDatabase from '../../../mock-api/db.json'
import { sanitizePayload } from '@/shared/security/sanitize'

const API_URL = process.env.NEXT_PUBLIC_API_URL
const MOCK_STORAGE_KEY = 'salesadmin:mock-api-db'

type MockDatabase = typeof mockDatabase
type MockCollectionName = {
  [Key in keyof MockDatabase]: MockDatabase[Key] extends unknown[] ? Key : never
}[keyof MockDatabase]
type MockRecord = Record<string, unknown> & { id?: string | number }

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function isBrowser() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
}

function loadMockDatabase(): MockDatabase {
  if (!isBrowser()) {
    return clone(mockDatabase)
  }

  const stored = window.localStorage.getItem(MOCK_STORAGE_KEY)
  if (!stored) {
    const initialData = clone(mockDatabase)
    window.localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify(initialData))
    return initialData
  }

  try {
    return JSON.parse(stored) as MockDatabase
  } catch {
    const initialData = clone(mockDatabase)
    window.localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify(initialData))
    return initialData
  }
}

function saveMockDatabase(database: MockDatabase) {
  if (isBrowser()) {
    window.localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify(database))
  }
}

function parseMockPath(path: string) {
  const [rawCollection, id, nested] = path.replace(/^\//, '').split('/')
  return {
    collection: rawCollection as keyof MockDatabase,
    id,
    nested,
  }
}

function isMockCollection(
  database: MockDatabase,
  collection: keyof MockDatabase,
): collection is MockCollectionName {
  return Array.isArray(database[collection])
}

function createId(collection: MockRecord[]) {
  let id = Math.random().toString(36).slice(2, 10)
  const usedIds = new Set(collection.map((item) => String(item.id ?? '')))
  while (usedIds.has(id)) {
    id = Math.random().toString(36).slice(2, 10)
  }
  return id
}

async function mockRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const method = init?.method ?? 'GET'
  const payload = init?.body ? (JSON.parse(String(init.body)) as MockRecord) : undefined
  const database = loadMockDatabase()
  const { collection, id, nested } = parseMockPath(path)

  if (collection === 'settings') {
    if (method === 'GET') {
      return clone(database.settings) as T
    }

    if (method === 'PATCH' || method === 'PUT') {
      database.settings = { ...database.settings, ...payload, id: database.settings.id }
      saveMockDatabase(database)
      return clone(database.settings) as T
    }
  }

  if (!isMockCollection(database, collection)) {
    throw new Error(`Recurso local no disponible: ${path}`)
  }

  if (nested) {
    return [] as T
  }

  const collectionItems = database[collection] as MockRecord[]

  if (method === 'GET') {
    if (!id) {
      return clone(collectionItems) as T
    }

    const item = collectionItems.find((entry) => String(entry.id) === id)
    if (!item) {
      throw new Error(`No se encontro el recurso ${path}`)
    }
    return clone(item) as T
  }

  if (method === 'POST') {
    const nextItem = {
      ...payload,
      id: payload?.id ?? createId(collectionItems),
    }
    collectionItems.push(nextItem)
    saveMockDatabase(database)
    return clone(nextItem) as T
  }

  if (method === 'PATCH' || method === 'PUT') {
    const index = collectionItems.findIndex((entry) => String(entry.id) === id)
    if (index < 0) {
      throw new Error(`No se encontro el recurso ${path}`)
    }

    const nextItem = { ...collectionItems[index], ...payload }
    collectionItems[index] = nextItem
    saveMockDatabase(database)
    return clone(nextItem) as T
  }

  if (method === 'DELETE') {
    const index = collectionItems.findIndex((entry) => String(entry.id) === id)
    if (index >= 0) {
      collectionItems.splice(index, 1)
      saveMockDatabase(database)
    }
    return undefined as T
  }

  throw new Error(`Metodo no soportado: ${method}`)
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  if (!API_URL) {
    return mockRequest<T>(path, init)
  }

  const response = await fetch(`${API_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
    },
    ...init,
  })

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as
      | { error?: string }
      | null
    throw new Error(payload?.error ?? `Error API ${response.status}`)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return response.json() as Promise<T>
}

export const apiClient = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body: unknown) =>
    request<T>(path, {
      method: 'POST',
      body: JSON.stringify(sanitizePayload(body)),
    }),
  patch: <T>(path: string, body: unknown) =>
    request<T>(path, {
      method: 'PATCH',
      body: JSON.stringify(sanitizePayload(body)),
    }),
  put: <T>(path: string, body: unknown) =>
    request<T>(path, {
      method: 'PUT',
      body: JSON.stringify(sanitizePayload(body)),
    }),
  delete: (path: string) =>
    request<void>(path, {
      method: 'DELETE',
    }),
}
