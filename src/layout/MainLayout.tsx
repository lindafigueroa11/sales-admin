'use client'

import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  getNavItemForPath,
  protectedNavItems,
} from '@/application/navigation/routes'
import type { AppPermission } from '@/domains/auth/types'
import { useAuth } from '../auth/useAuth'

interface MainLayoutProps {
  children: ReactNode
}

const navIcons: Record<AppPermission, string> = {
  dashboard: '\u2302',
  pos: '\u25a3',
  pedidos: '\u25a4',
  productos: '\u2b21',
  inventario: '\u25b3',
  clientes: '\u25cc',
  reportes: '\u25a5',
  configuracion: '\u2699',
  adminUsuarios: 'AD',
}

const pageSubtitles: Partial<Record<AppPermission, string>> = {
  dashboard: 'Resumen ejecutivo, alertas y rendimiento operativo',
  productos: 'Gestiona el portafolio comercial de la empresa',
  inventario: 'Control de stock, movimientos y alertas',
  pos: 'Cobro r\u00e1pido, productos y m\u00e9todos de pago',
  clientes: 'Relaciona compras, historial y segmentaci\u00f3n',
  reportes: 'M\u00e9tricas clave para la toma de decisiones',
  configuracion: 'Preferencias generales del negocio',
  adminUsuarios: 'Usuarios, permisos y puntos de venta',
  pedidos: 'Operaciones, estados y seguimiento',
}

function formatToday() {
  return new Intl.DateTimeFormat('es-MX', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date())
}

export function MainLayout({ children }: MainLayoutProps) {
  const { user, logout, canAccess } = useAuth()
  const pathname = usePathname()
  const [showUserMenu, setShowUserMenu] = useState(false)
  const visibleItems = protectedNavItems.filter((item) => canAccess(item.permission))
  const currentItem = getNavItemForPath(pathname)
  const today = useMemo(() => formatToday(), [])
  const initials = (user?.nombre ?? user?.username ?? 'AD')
    .split(' ')
    .map((chunk) => chunk[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark" aria-hidden>
            <span />
            <span />
            <span />
            <span />
          </span>
          <div>
            <h2>{'Administraci\u00f3n de Ventas'}</h2>
            <p className="brand-subtitle">Suite comercial</p>
          </div>
        </div>

        <nav className="nav-links" aria-label={'Navegaci\u00f3n principal'}>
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
              <span className="nav-item-badge" aria-hidden>
                {navIcons[item.permission]}
              </span>
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className="sidebar-user-card"
            onClick={() => setShowUserMenu((prev) => !prev)}
          >
            <span className="user-avatar" aria-hidden>
              {initials}
            </span>
            <span className="sidebar-user-copy">
              <strong>{user?.nombre ?? user?.username ?? 'Administrador'}</strong>
              <small>{user?.username ?? 'admin@empresa.com'}</small>
              <em>{'\u25cf En l\u00ednea'}</em>
            </span>
            <span className="user-caret" aria-hidden>
              {showUserMenu ? '\u2303' : '\u2304'}
            </span>
          </button>
          {showUserMenu && (
            <div className="user-menu">
              <p className="user-menu-name">{user?.nombre ?? user?.username}</p>
              <p className="user-menu-role">Rol: {user?.role ?? 'N/D'}</p>
              <button type="button" className="button logout-button" onClick={logout}>
                {'Cerrar sesi\u00f3n'}
              </button>
            </div>
          )}
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-page">
            <h1>{currentItem?.label ?? 'M\u00f3dulo'}</h1>
            <p className="muted">
              {currentItem ? pageSubtitles[currentItem.permission] : 'Operaci\u00f3n diaria'}
            </p>
          </div>
          <div className="topbar-actions">
            <label className="global-search">
              <span aria-hidden>{'\u2315'}</span>
              <input placeholder="Buscar productos, clientes, tickets..." />
              <kbd>{'\u2318 K'}</kbd>
            </label>
            <button type="button" className="date-pill">
              <span aria-hidden>{'\u25a3'}</span>
              {today}
              <span aria-hidden>{'\u2304'}</span>
            </button>
            <button type="button" className="notification-button" aria-label="Notificaciones">
              {'\u25ce'}
              <span>2</span>
            </button>
          </div>
        </header>
        <div className="page-content">{children}</div>
      </main>
    </div>
  )
}
