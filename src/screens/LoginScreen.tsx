'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { sanitizeRedirectPath, sanitizeString } from '@/shared/security/sanitize'
import { useAuth } from '../auth/useAuth'

export function LoginScreen() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const { login, isAuthenticated } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirectPath = sanitizeRedirectPath(
    searchParams.get('redirect'),
    '/dashboard',
  )

  useEffect(() => {
    if (isAuthenticated) {
      router.replace('/dashboard')
    }
  }, [isAuthenticated, router])

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const sanitizedUsername = sanitizeString(username)
    const sanitizedPassword = sanitizeString(password, { trim: false })
    const ok = await login({
      username: sanitizedUsername,
      password: sanitizedPassword,
    })
    if (!ok) {
      setError('Credenciales invalidas')
      return
    }
    router.replace(redirectPath)
  }

  return (
    <main className="login-page">
      <section className="card login-card">
        <h1>Ingreso al sistema</h1>
        <p className="hint">
          Usuario admin inicial: <code>admin / admin123</code>
          <br />
          Usuario cajero inicial: <code>cajero / cajero123</code>
        </p>
        {error && <p className="error">{error}</p>}
        <form className="form" onSubmit={onSubmit}>
          <label>
            Usuario
            <input
              value={username}
              onChange={(e) =>
                setUsername(sanitizeString(e.target.value, { trim: false }))
              }
              required
            />
          </label>
          <label>
            Contrasena
            <input
              type="password"
              value={password}
              onChange={(e) =>
                setPassword(sanitizeString(e.target.value, { trim: false }))
              }
              required
            />
          </label>
          <button className="button" type="submit">
            Entrar
          </button>
        </form>
      </section>
    </main>
  )
}
