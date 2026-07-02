'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type FormEvent, useState } from 'react'

export default function SignupPage() {
  const router = useRouter()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setLoading(true)

    const form = new FormData(event.currentTarget)
    const payload = {
      businessName: String(form.get('businessName') ?? ''),
      nombre: String(form.get('nombre') ?? ''),
      username: String(form.get('username') ?? ''),
      password: String(form.get('password') ?? ''),
    }

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!response.ok) {
        const body = await response.json().catch(() => null)
        throw new Error(body?.error ?? 'No se pudo crear la cuenta')
      }
      router.replace('/dashboard')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear la cuenta')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="signup-page">
      <section className="signup-card card">
        <Link href="/" className="signup-back">Volver al inicio</Link>
        <p className="login-kicker">SalesAdmin Pro</p>
        <h1>Crea tu espacio de administracion</h1>
        <p className="muted">Registra tu empresa y entra directo al panel con permisos de administrador.</p>
        {error && <p className="error">{error}</p>}
        <form className="form" onSubmit={onSubmit}>
          <label>
            Nombre del negocio
            <input name="businessName" required placeholder="Mi tienda" />
          </label>
          <label>
            Tu nombre
            <input name="nombre" required placeholder="Administrador" />
          </label>
          <label>
            Usuario o email
            <input name="username" required placeholder="admin@mitienda.com" />
          </label>
          <label>
            Contrasena
            <input name="password" required minLength={8} type="password" placeholder="Minimo 8 caracteres" />
          </label>
          <button className="button" type="submit" disabled={loading}>
            {loading ? 'Creando cuenta...' : 'Crear cuenta'}
          </button>
        </form>
        <p className="signup-login-hint">
          Ya tienes cuenta? <Link href="/login">Inicia sesion</Link>
        </p>
      </section>
    </main>
  )
}
