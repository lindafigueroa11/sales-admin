import { NextResponse } from 'next/server'
import { query } from '@/infrastructure/database/pool'
import { verifyPassword } from '@/infrastructure/auth/password'
import { createSession } from '@/infrastructure/auth/session'
import { apiError, getString, ApiError } from '@/shared/http/responses'
import type { AppPermission, UserRole } from '@/domains/auth/types'

interface LoginRow {
  id: string
  business_id: string
  business_name: string
  nombre: string
  username: string
  password_hash: string
  role: UserRole
  permisos: AppPermission[]
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const username = getString(body.username, 'Usuario', { required: true, maxLength: 120 })
    const password = getString(body.password, 'Contrasena', { required: true, maxLength: 200 })

    const result = await query<LoginRow>(
      `SELECT
         u.id,
         b.id AS business_id,
         b.name AS business_name,
         u.nombre,
         u.username,
         u.password_hash,
         bm.role,
         COALESCE(array_agg(up.permission) FILTER (WHERE up.permission IS NOT NULL), '{}') AS permisos
       FROM app_users u
       JOIN business_memberships bm ON bm.user_id = u.id AND bm.activo = true
       JOIN businesses b ON b.id = bm.business_id AND b.active = true
       LEFT JOIN user_permissions up ON up.user_id = u.id AND up.business_id = b.id
       WHERE u.username = $1 AND u.activo = true
       GROUP BY u.id, b.id, bm.role
       ORDER BY MIN(bm.created_at) ASC
       LIMIT 1`,
      [username],
    )

    const match = result.rows[0]
    if (!match || !(await verifyPassword(password, match.password_hash))) {
      throw new ApiError('Usuario o contrasena incorrectos', 401)
    }

    await createSession(match.id, match.business_id)

    return NextResponse.json({
      user: {
        id: match.id,
        businessId: match.business_id,
        businessName: match.business_name,
        nombre: match.nombre,
        username: match.username,
        role: match.role,
        permisos: match.permisos,
      },
    })
  } catch (error) {
    return apiError(error)
  }
}
