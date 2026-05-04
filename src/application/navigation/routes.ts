import type { AppPermission } from '@/domains/auth/types'

export interface ProtectedNavItem {
  path: string
  label: string
  permission: AppPermission
}

export const protectedNavItems: ProtectedNavItem[] = [
  { path: '/dashboard', label: 'Dashboard', permission: 'dashboard' },
  { path: '/pos', label: 'Punto de venta', permission: 'pos' },
  { path: '/pedidos', label: 'Pedidos', permission: 'pedidos' },
  { path: '/productos', label: 'Productos', permission: 'productos' },
  { path: '/inventario', label: 'Inventario', permission: 'inventario' },
  { path: '/clientes', label: 'Clientes', permission: 'clientes' },
  { path: '/reportes', label: 'Reportes', permission: 'reportes' },
  { path: '/configuracion', label: 'Configuracion', permission: 'configuracion' },
  { path: '/admin/usuarios', label: 'Admin usuarios', permission: 'adminUsuarios' },
]

export function getPermissionForPath(pathname: string): AppPermission | undefined {
  const sorted = [...protectedNavItems].sort((a, b) => b.path.length - a.path.length)
  const match = sorted.find((item) => {
    if (pathname === item.path) return true
    return pathname.startsWith(`${item.path}/`)
  })
  return match?.permission
}

export function getFirstAllowedPath(
  canAccess: (permission: AppPermission) => boolean,
): string {
  return protectedNavItems.find((item) => canAccess(item.permission))?.path ?? '/login'
}
