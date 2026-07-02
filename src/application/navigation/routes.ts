import type { AppPermission } from '@/domains/auth/types'

export interface ProtectedNavItem {
  path: string
  label: string
  shortLabel: string
  permission: AppPermission
}

export const protectedNavItems: ProtectedNavItem[] = [
  { path: '/dashboard', label: 'Inicio', shortLabel: 'IN', permission: 'dashboard' },
  { path: '/productos', label: 'Productos', shortLabel: 'PR', permission: 'productos' },
  { path: '/inventario', label: 'Inventario', shortLabel: 'IV', permission: 'inventario' },
  { path: '/pos', label: 'Punto de venta', shortLabel: 'PV', permission: 'pos' },
  { path: '/pedidos', label: 'Ventas', shortLabel: 'VT', permission: 'pedidos' },
  { path: '/clientes', label: 'Clientes', shortLabel: 'CL', permission: 'clientes' },
  { path: '/reportes', label: 'Reportes', shortLabel: 'RP', permission: 'reportes' },
  {
    path: '/configuracion',
    label: 'Configuraci\u00f3n',
    shortLabel: 'CF',
    permission: 'configuracion',
  },
  {
    path: '/admin/usuarios',
    label: 'Admin usuarios',
    shortLabel: 'AU',
    permission: 'adminUsuarios',
  },
]

export function getPermissionForPath(pathname: string): AppPermission | undefined {
  const sorted = [...protectedNavItems].sort((a, b) => b.path.length - a.path.length)
  const match = sorted.find((item) => {
    if (pathname === item.path) return true
    return pathname.startsWith(`${item.path}/`)
  })
  return match?.permission
}

export function getNavItemForPath(pathname: string): ProtectedNavItem | undefined {
  const sorted = [...protectedNavItems].sort((a, b) => b.path.length - a.path.length)
  return sorted.find((item) => pathname === item.path || pathname.startsWith(`${item.path}/`))
}

export function getFirstAllowedPath(
  canAccess: (permission: AppPermission) => boolean,
): string {
  return protectedNavItems.find((item) => canAccess(item.permission))?.path ?? '/login'
}
