'use client'

import type { ReactNode } from 'react'
import { AuthGate } from '@/application/auth/AuthGate'
import { MainLayout } from '@/layout/MainLayout'

export default function ProtectedLayout({
  children,
}: {
  children: ReactNode
}) {
  return (
    <AuthGate>
      <MainLayout>{children}</MainLayout>
    </AuthGate>
  )
}
