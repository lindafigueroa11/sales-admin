'use client'

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react'
import type { AuthUser } from '../types'
import {
  AuthContext,
  type AuthContextValue,
  type LoginPayload,
} from './context'
import { sanitizeString } from '@/shared/security/sanitize'

async function readCurrentUser(): Promise<AuthUser | null> {
  const response = await fetch('/api/auth/me', { credentials: 'include' })
  if (!response.ok) return null
  const payload = (await response.json()) as { user: AuthUser | null }
  return payload.user
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    readCurrentUser()
      .then((nextUser) => {
        if (mounted) setUser(nextUser)
      })
      .finally(() => {
        if (mounted) setIsLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [])

  const login = async ({ username, password }: LoginPayload) => {
    const sanitizedUsername = sanitizeString(username)
    const sanitizedPassword = sanitizeString(password, { trim: false })

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: sanitizedUsername, password: sanitizedPassword }),
      })
      if (!response.ok) return false
      const payload = (await response.json()) as { user: AuthUser }
      setUser(payload.user)
      return true
    } catch {
      return false
    }
  }

  const logout = async () => {
    setUser(null)
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
    }).catch(() => undefined)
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
      isLoading,
      login,
      logout,
      canAccess,
    }),
    [canAccess, isLoading, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
