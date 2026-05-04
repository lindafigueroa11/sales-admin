'use client'

import {
  useCallback,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react'
import type { AppUser, AuthUser } from '../types'
import {
  AuthContext,
  type AuthContextValue,
  type LoginPayload,
} from './context'
import { usersService } from '@/domains/users/services/usersService'
import { sanitizeString } from '@/shared/security/sanitize'

const LOCAL_STORAGE_KEY = 'sales-admin-user'

function getInitialUser(): AuthUser | null {
  if (typeof window === 'undefined') {
    return null
  }

  const raw = localStorage.getItem(LOCAL_STORAGE_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as AuthUser
  } catch {
    localStorage.removeItem(LOCAL_STORAGE_KEY)
    return null
  }
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<AuthUser | null>(getInitialUser)

  const login = async ({ username, password }: LoginPayload) => {
    const sanitizedUsername = sanitizeString(username)
    const sanitizedPassword = sanitizeString(password, { trim: false })

    try {
      const users = await usersService.list()
      const match = users.find(
        (item: AppUser) =>
          item.username === sanitizedUsername &&
          item.password === sanitizedPassword &&
          item.activo,
      )
      if (!match) return false

      const nextUser: AuthUser = {
        id: match.id,
        nombre: match.nombre,
        username: match.username,
        role: match.role,
        permisos: match.permisos,
      }
      setUser(nextUser)
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(nextUser))
      return true
    } catch {
      return false
    }
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem(LOCAL_STORAGE_KEY)
  }

  const canAccess = useCallback(
    (permission: AuthUser['permisos'][number]) => {
      if (!user) return false
      if (user.role === 'admin') return true
      return user.permisos.includes(permission)
    },
    [user],
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: !!user,
      login,
      logout,
      canAccess,
    }),
    [canAccess, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
