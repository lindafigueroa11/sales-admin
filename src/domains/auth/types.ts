export type UserRole = 'admin' | 'cajero'

export type AppPermission =
  | 'dashboard'
  | 'pos'
  | 'pedidos'
  | 'productos'
  | 'inventario'
  | 'clientes'
  | 'reportes'
  | 'configuracion'
  | 'adminUsuarios'

export interface AuthUser {
  id: string
  businessId: string
  businessName: string
  nombre: string
  username: string
  role: UserRole
  permisos: AppPermission[]
}

export interface AppUser {
  id: string
  businessId?: string
  businessName?: string
  nombre: string
  username: string
  password?: string
  role: UserRole
  permisos: AppPermission[]
  activo: boolean
}
