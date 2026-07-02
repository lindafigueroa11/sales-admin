import { NextResponse } from 'next/server'
import { withTransaction } from '@/infrastructure/database/pool'
import { hashPassword } from '@/infrastructure/auth/password'
import { createSession } from '@/infrastructure/auth/session'
import { apiError, getString, ApiError } from '@/shared/http/responses'
import type { AppPermission } from '@/domains/auth/types'

const adminPermissions: AppPermission[] = [
  'dashboard',
  'pos',
  'pedidos',
  'productos',
  'inventario',
  'clientes',
  'reportes',
  'configuracion',
  'adminUsuarios',
]

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48) || 'empresa'
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const businessName = getString(body.businessName, 'Empresa', { required: true, maxLength: 120 })
    const nombre = getString(body.nombre, 'Nombre', { required: true, maxLength: 120 })
    const username = getString(body.username, 'Usuario', { required: true, maxLength: 120 })
    const password = getString(body.password, 'Contrasena', { required: true, maxLength: 200 })

    if (password.length < 8) {
      throw new ApiError('La contrasena debe tener al menos 8 caracteres')
    }

    const user = await withTransaction(async (client) => {
      const slug = `${slugify(businessName)}-${Math.random().toString(36).slice(2, 7)}`
      const passwordHash = await hashPassword(password)

      const businessResult = await client.query(
        `INSERT INTO businesses (name, slug)
         VALUES ($1, $2)
         RETURNING id, name`,
        [businessName, slug],
      )
      const business = businessResult.rows[0]

      const userResult = await client.query(
        `INSERT INTO app_users (nombre, username, password_hash)
         VALUES ($1, $2, $3)
         RETURNING id, nombre, username`,
        [nombre, username, passwordHash],
      )
      const appUser = userResult.rows[0]

      await client.query(
        `INSERT INTO business_memberships (business_id, user_id, role)
         VALUES ($1, $2, 'admin')`,
        [business.id, appUser.id],
      )

      for (const permission of adminPermissions) {
        await client.query(
          `INSERT INTO user_permissions (business_id, user_id, permission)
           VALUES ($1, $2, $3)`,
          [business.id, appUser.id, permission],
        )
      }

      await client.query(
        `INSERT INTO business_settings (business_id, business_name)
         VALUES ($1, $2)`,
        [business.id, business.name],
      )
      await client.query(
        `INSERT INTO pos_terminals (business_id, nombre)
         VALUES ($1, 'Caja principal')`,
        [business.id],
      )

      return {
        id: appUser.id,
        businessId: business.id,
        businessName: business.name,
        nombre: appUser.nombre,
        username: appUser.username,
        role: 'admin' as const,
        permisos: adminPermissions,
      }
    })

    await createSession(user.id, user.businessId)
    return NextResponse.json({ user }, { status: 201 })
  } catch (error) {
    return apiError(error)
  }
}
