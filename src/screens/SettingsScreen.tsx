import { useEffect, useState } from 'react'
import { settingsService } from '@/domains/settings/services/settingsService'
import type { Settings } from '@/domains/settings/types'
import type { FormEvent } from 'react'

const paymentOptions = ['efectivo', 'tarjeta', 'transferencia']

export function SettingsScreen() {
  const [settings, setSettings] = useState<Settings | null>(null)
  const [draft, setDraft] = useState<Settings | null>(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let mounted = true
    settingsService
      .get()
      .then((data) => {
        if (mounted) {
          setSettings(data)
          setDraft(data)
          setError('')
          setLoading(false)
        }
      })
      .catch(() => {
        if (mounted) {
          setError('No se pudo cargar la configuracion')
          setLoading(false)
        }
      })
    return () => {
      mounted = false
    }
  }, [])

  const onToggleMethod = (method: string) => {
    setDraft((prev) => {
      if (!prev) return prev
      const exists = prev.metodosPagoHabilitados.includes(method)
      const metodosPagoHabilitados = exists
        ? prev.metodosPagoHabilitados.filter((item) => item !== method)
        : [...prev.metodosPagoHabilitados, method]

      return { ...prev, metodosPagoHabilitados }
    })
  }

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!draft) return
    if (!draft.nombreLocal.trim()) {
      setError('El nombre del local es obligatorio')
      setMessage('')
      return
    }
    if (draft.impuesto < 0 || draft.impuesto > 30) {
      setError('El impuesto debe estar entre 0 y 30')
      setMessage('')
      return
    }
    if (draft.metodosPagoHabilitados.length === 0) {
      setError('Activa al menos un metodo de pago')
      setMessage('')
      return
    }

    try {
      setSaving(true)
      const payload = {
        ...draft,
        nombreLocal: draft.nombreLocal.trim(),
      }
      await settingsService.update(payload)
      setSettings(payload)
      setDraft(payload)
      setMessage('Configuracion actualizada')
      setError('')
    } catch {
      setError('No se pudo guardar la configuracion')
      setMessage('')
    } finally {
      setSaving(false)
    }
  }

  if (loading || !draft) {
    return (
      <section>
        <h1>Configuracion</h1>
        <p>Cargando...</p>
      </section>
    )
  }

  const hasChanges = JSON.stringify(settings) !== JSON.stringify(draft)

  return (
    <section>
      <h1>Configuracion</h1>
      {error && <p className="error">{error}</p>}
      {message && <p className="success">{message}</p>}
      <div className="settings-grid">
        <form className="form card" onSubmit={onSubmit}>
          <h3>Datos del local</h3>
          <label>
            Nombre del local
            <input
              value={draft.nombreLocal}
              onChange={(e) =>
                setDraft((prev) =>
                  prev ? { ...prev, nombreLocal: e.target.value } : prev,
                )
              }
              required
            />
          </label>
          <label>
            Impuesto (%)
            <input
              type="number"
              min="0"
              max="30"
              step="0.1"
              value={draft.impuesto}
              onChange={(e) =>
                setDraft((prev) =>
                  prev ? { ...prev, impuesto: Number(e.target.value) } : prev,
                )
              }
              required
            />
          </label>
          <fieldset className="card-inner">
            <legend>Metodos de pago habilitados</legend>
            {paymentOptions.map((option) => (
              <label key={option} className="checkbox">
                <input
                  type="checkbox"
                  checked={draft.metodosPagoHabilitados.includes(option)}
                  onChange={() => onToggleMethod(option)}
                />
                {option}
              </label>
            ))}
          </fieldset>
          <div className="row">
            <button type="submit" className="button" disabled={!hasChanges || saving}>
              {saving ? 'Guardando...' : 'Guardar configuracion'}
            </button>
            <button
              type="button"
              className="button secondary"
              disabled={!hasChanges || saving}
              onClick={() => {
                setDraft(settings)
                setError('')
                setMessage('')
              }}
            >
              Restablecer cambios
            </button>
          </div>
        </form>

        <article className="card">
          <h3>Resumen actual</h3>
          <p>
            <strong>Local:</strong> {draft.nombreLocal}
          </p>
          <p>
            <strong>Impuesto:</strong> {draft.impuesto}%
          </p>
          <p>
            <strong>Metodos:</strong>{' '}
            {draft.metodosPagoHabilitados.length > 0
              ? draft.metodosPagoHabilitados.join(', ')
              : 'Ninguno'}
          </p>
          <p className={hasChanges ? 'warning' : 'success'}>
            {hasChanges
              ? 'Hay cambios pendientes por guardar.'
              : 'Configuracion sincronizada.'}
          </p>
        </article>
      </div>
    </section>
  )
}
