'use client'

import { createContext } from 'react'
import type { AppPermission, AuthUser } from '@/domains/auth/types'

export interface LoginPayload {
  username: string
  password: string
}

export interface AuthContextValue {
  user: AuthUser | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (payload: LoginPayload) => Promise<boolean>
  logout: () => Promise<void>
  canAccess: (permission: AppPermission) => boolean
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined)
