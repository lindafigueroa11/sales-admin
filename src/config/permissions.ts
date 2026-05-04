import { protectedNavItems } from '@/application/navigation/routes'
import type { AppPermission } from '@/domains/auth/types'

export const permissionOptions: Array<{ key: AppPermission; label: string }> =
  protectedNavItems.map((item) => ({
    key: item.permission,
    label:
      item.permission === 'adminUsuarios' ? 'Administracion de usuarios' : item.label,
  }))
