import { createHash, randomBytes } from 'node:crypto'
import { cookies } from 'next/headers'
import { query } from '@/infrastructure/database/pool'
import type { AppPermission, AuthUser, UserRole } from '@/domains/auth/types'

const SESSION_COOKIE = 'sales_admin_session'
const SESSION_HOURS = 12

interface UserRow {
  id: string
  business_id: string
  business_name: string
  nombre: string
  username: string
  role: UserRole
  permisos: AppPermission[]
}

function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

export async function createSession(userId: string, businessId: string) {
  const token = randomBytes(32).toString('base64url')
  const tokenHash = hashToken(token)
  const expiresAt = new Date(Date.now() + SESSION_HOURS * 60 * 60 * 1000)

  await query(
    `INSERT INTO sessions (business_id, user_id, token_hash, expires_at)
     VALUES ($1, $2, $3, $4)`,
    [businessId, userId, tokenHash, expiresAt],
  )

  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: expiresAt,
  })
}

export async function destroySession() {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE)?.value
  if (token) {
    await query('DELETE FROM sessions WHERE token_hash = $1', [hashToken(token)])
  }
  cookieStore.delete(SESSION_COOKIE)
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return null

  const result = await query<UserRow>(
    `SELECT
       u.id,
       b.id AS business_id,
       b.name AS business_name,
       u.nombre,
       u.username,
       bm.role,
       COALESCE(array_agg(up.permission) FILTER (WHERE up.permission IS NOT NULL), '{}') AS permisos
     FROM sessions s
     JOIN app_users u ON u.id = s.user_id
     JOIN businesses b ON b.id = s.business_id
     JOIN business_memberships bm ON bm.user_id = u.id AND bm.business_id = b.id
     LEFT JOIN user_permissions up ON up.user_id = u.id AND up.business_id = b.id
     WHERE s.token_hash = $1
       AND s.expires_at > now()
       AND u.activo = true
       AND b.active = true
       AND bm.activo = true
     GROUP BY u.id, b.id, bm.role`,
    [hashToken(token)],
  )

  const user = result.rows[0]
  if (!user) return null
  return {
    id: user.id,
    businessId: user.business_id,
    businessName: user.business_name,
    nombre: user.nombre,
    username: user.username,
    role: user.role,
    permisos: user.permisos,
  }
}

export async function requireUser(permission?: AppPermission): Promise<AuthUser> {
  const user = await getCurrentUser()
  if (!user) {
    throw new AuthError('No autenticado', 401)
  }
  if (permission && user.role !== 'admin' && !user.permisos.includes(permission)) {
    throw new AuthError('No autorizado', 403)
  }
  return user
}

export class AuthError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message)
  }
}
