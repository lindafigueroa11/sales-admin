import { describe, expect, it } from 'vitest'
import type { AppPermission } from '@/domains/auth/types'
import { getFirstAllowedPath, getPermissionForPath } from './routes'

describe('navigation routes', () => {
  it('resuelve permisos por ruta protegida', () => {
    expect(getPermissionForPath('/dashboard')).toBe('dashboard')
    expect(getPermissionForPath('/admin/usuarios')).toBe('adminUsuarios')
    expect(getPermissionForPath('/admin/usuarios/detalle')).toBe('adminUsuarios')
    expect(getPermissionForPath('/login')).toBeUndefined()
  })

  it('calcula la primera ruta permitida para fallback', () => {
    const canAccess = (permission: AppPermission) => permission === 'clientes'
    expect(getFirstAllowedPath(canAccess)).toBe('/clientes')
  })
})
