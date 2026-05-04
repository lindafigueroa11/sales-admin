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
  const { isAuthenticated, canAccess } = useAuth()
  const pathname = usePathname()
  const router = useRouter()

  useEffect(() => {
    if (!isAuthenticated) {
      const redirect = pathname ? `?redirect=${encodeURIComponent(pathname)}` : ''
      router.replace(`/login${redirect}`)
      return
    }

    const requiredPermission = getPermissionForPath(pathname)
    if (requiredPermission && !canAccess(requiredPermission)) {
      router.replace(getFirstAllowedPath(canAccess))
    }
  }, [canAccess, isAuthenticated, pathname, router])

  if (!isAuthenticated) {
    return <p>Cargando...</p>
  }

  const requiredPermission = getPermissionForPath(pathname)
  if (requiredPermission && !canAccess(requiredPermission)) {
    return <p>Cargando...</p>
  }

  return <>{children}</>
}
