'use client'

import { useState } from 'react'
import type { ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { protectedNavItems } from '@/application/navigation/routes'
import { useAuth } from '../auth/useAuth'

interface MainLayoutProps {
  children: ReactNode
}

export function MainLayout({ children }: MainLayoutProps) {
  const { user, logout, canAccess } = useAuth()
  const pathname = usePathname()
  const [showUserMenu, setShowUserMenu] = useState(false)
  const visibleItems = protectedNavItems.filter((item) => canAccess(item.permission))

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <h2>Restaurante Admin</h2>
        <nav className="nav-links">
          {visibleItems.map((item) => (
            <Link
              key={item.path}
              href={item.path}
              className={
                pathname === item.path || pathname.startsWith(`${item.path}/`)
                  ? 'active-link'
                  : ''
              }
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="sidebar-footer">
          <button
            type="button"
            className="user-trigger"
            onClick={() => setShowUserMenu((prev) => !prev)}
          >
            <span className="user-avatar" aria-hidden>
              👤
            </span>
            <span className="user-role-label">Rol: {user?.role ?? 'N/D'}</span>
            <span className="user-caret" aria-hidden>
              {showUserMenu ? '▴' : '▾'}
            </span>
          </button>
          {showUserMenu && (
            <div className="user-menu">
              <p className="user-menu-name">{user?.nombre ?? user?.username}</p>
              <button type="button" className="button logout-button" onClick={logout}>
                Cerrar sesion
              </button>
            </div>
          )}
        </div>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}
