'use client'

import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { getFirstAllowedPath, getPermissionForPath } from '@/application/navigation/routes'
import { useAuth } from '@/auth/useAuth'

interface AuthGateProps {
  children: ReactNode
}

export function AuthGate({ children }: AuthGateProps) {
  const { isAuthenticated, isLoading, canAccess } = useAuth()
  const pathname = usePathname()
  const router = useRouter()

  useEffect(() => {
    if (isLoading) return

    if (!isAuthenticated) {
      const redirect = pathname ? `?redirect=${encodeURIComponent(pathname)}` : ''
      router.replace(`/login${redirect}`)
      return
    }

    const requiredPermission = getPermissionForPath(pathname)
    if (requiredPermission && !canAccess(requiredPermission)) {
      router.replace(getFirstAllowedPath(canAccess))
    }
  }, [canAccess, isAuthenticated, isLoading, pathname, router])

  if (isLoading || !isAuthenticated) {
    return (
      <div className="auth-loading-screen">
        <div className="auth-loading-card">
          <div className="auth-loading-spinner" />
          <p>Validando sesion...</p>
        </div>
      </div>
    )
  }

  const requiredPermission = getPermissionForPath(pathname)
  if (requiredPermission && !canAccess(requiredPermission)) {
    return (
      <div className="auth-loading-screen">
        <div className="auth-loading-card">
          <div className="auth-loading-spinner" />
          <p>Cargando modulo permitido...</p>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
