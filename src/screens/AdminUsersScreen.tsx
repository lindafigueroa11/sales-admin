import { useEffect, useState, type FormEvent } from 'react'
import { permissionOptions } from '../config/permissions'
import { posService } from '@/domains/pos/services/posService'
import type { PosPoint } from '@/domains/pos/types'
import { usersService } from '@/domains/users/services/usersService'
import type { AppPermission, AppUser, UserRole } from '@/domains/auth/types'

const initialForm: Omit<AppUser, 'id'> = {
  nombre: '',
  username: '',
  password: '',
  role: 'cajero',
  permisos: ['dashboard', 'pos', 'pedidos', 'clientes'],
  activo: true,
}

export function AdminUsersScreen() {
  const [activeTab, setActiveTab] = useState<'usuarios' | 'puntosVenta'>('usuarios')
  const [users, setUsers] = useState<AppUser[]>([])
  const [form, setForm] = useState(initialForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(true)
  const [posPoints, setPosPoints] = useState<PosPoint[]>([])
  const [loadingPosPoints, setLoadingPosPoints] = useState(true)

  const loadUsers = async () => {
    try {
      const data = await usersService.list()
      setUsers(data)
      setError('')
    } catch {
      setError('No se pudieron cargar los usuarios')
    } finally {
      setLoading(false)
    }
  }

  const loadPosPoints = async () => {
    try {
      const data = await posService.list()
      setPosPoints(data)
      setError('')
    } catch {
      setError('No se pudieron cargar los puntos de venta')
    } finally {
      setLoadingPosPoints(false)
    }
  }

  useEffect(() => {
    let mounted = true
    usersService
      .list()
      .then((data) => {
        if (mounted) {
          setUsers(data)
          setError('')
          setLoading(false)
        }
      })
      .catch(() => {
        if (mounted) {
          setError('No se pudieron cargar los usuarios')
          setLoading(false)
        }
      })
    return () => {
      mounted = false
    }
  }, [])

  useEffect(() => {
    let mounted = true
    posService
      .list()
      .then((data) => {
        if (mounted) {
          setPosPoints(data)
          setError('')
          setLoadingPosPoints(false)
        }
      })
      .catch(() => {
        if (mounted) {
          setError('No se pudieron cargar los puntos de venta')
          setLoadingPosPoints(false)
        }
      })
    return () => {
      mounted = false
    }
  }, [])

  const onTogglePermission = (permission: AppPermission) => {
    setForm((prev) => {
      const exists = prev.permisos.includes(permission)
      return {
        ...prev,
        permisos: exists
          ? prev.permisos.filter((item) => item !== permission)
          : [...prev.permisos, permission],
      }
    })
  }

  const onRoleChange = (role: UserRole) => {
    if (role === 'admin') {
      setForm((prev) => ({
        ...prev,
        role,
        permisos: permissionOptions.map((item) => item.key),
      }))
      return
    }
    setForm((prev) => ({ ...prev, role }))
  }

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!form.nombre.trim() || !form.username.trim()) {
      setError('Nombre y usuario son obligatorios')
      return
    }
    if (!editingId && !(form.password ?? '').trim()) {
      setError('La contrasena es obligatoria para crear usuarios')
      return
    }
    if (form.permisos.length === 0) {
      setError('Selecciona al menos un permiso')
      return
    }

    try {
      const payload: Omit<AppUser, 'id'> = {
        ...form,
        nombre: form.nombre.trim(),
        username: form.username.trim(),
      }
      if (editingId) {
        await usersService.update(editingId, payload)
        setSuccess('Usuario actualizado')
      } else {
        await usersService.create(payload)
        setSuccess('Usuario creado')
      }
      setError('')
      setEditingId(null)
      setForm(initialForm)
      await loadUsers()
    } catch {
      setError('No se pudo guardar el usuario')
    }
  }

  const onEdit = (user: AppUser) => {
    setEditingId(user.id)
    setForm({
      nombre: user.nombre,
      username: user.username,
      password: user.password ?? '',
      role: user.role,
      permisos: user.permisos,
      activo: user.activo,
    })
    setError('')
    setSuccess('')
  }

  const onDelete = async (id: string) => {
    try {
      await usersService.remove(id)
      if (editingId === id) {
        setEditingId(null)
        setForm(initialForm)
      }
      setSuccess('Usuario eliminado')
      setError('')
      await loadUsers()
    } catch {
      setError('No se pudo eliminar el usuario')
    }
  }

  const closePoint = async (point: PosPoint) => {
    try {
      await posService.update(point.id, {
        activo: false,
        cerradoEn: new Date().toISOString(),
      })
      setSuccess('Punto de venta cerrado')
      setError('')
      await loadPosPoints()
    } catch {
      setError('No se pudo cerrar el punto de venta')
    }
  }

  return (
    <section>
      <h1>Administracion de usuarios</h1>
      {error && <p className="error">{error}</p>}
      {success && <p className="success">{success}</p>}

      <div className="tabs">
        <button
          type="button"
          className={`tab-button ${activeTab === 'usuarios' ? 'active' : ''}`}
          onClick={() => setActiveTab('usuarios')}
        >
          Usuarios
        </button>
        <button
          type="button"
          className={`tab-button ${activeTab === 'puntosVenta' ? 'active' : ''}`}
          onClick={() => setActiveTab('puntosVenta')}
        >
          Puntos de venta
        </button>
      </div>

      {activeTab === 'usuarios' && (
        <div className="split">
          <form className="form card" onSubmit={onSubmit}>
            <h3>{editingId ? 'Editar usuario' : 'Nuevo usuario'}</h3>
            <label>
              Nombre
              <input
                value={form.nombre}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, nombre: event.target.value }))
                }
                required
              />
            </label>
            <label>
              Usuario
              <input
                value={form.username}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, username: event.target.value }))
                }
                required
              />
            </label>
            <label>
              Contrasena
              <input
                type="password"
                value={form.password ?? ''}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, password: event.target.value }))
                }
                required={!editingId}
              />
            </label>
            <label>
              Rol
              <select
                value={form.role}
                onChange={(event) => onRoleChange(event.target.value as UserRole)}
              >
                <option value="cajero">cajero</option>
                <option value="admin">admin</option>
              </select>
            </label>
            <fieldset className="card-inner">
              <legend>Permisos de acceso</legend>
              {permissionOptions.map((permission) => (
                <label key={permission.key} className="checkbox">
                  <input
                    type="checkbox"
                    checked={form.permisos.includes(permission.key)}
                    onChange={() => onTogglePermission(permission.key)}
                  />
                  {permission.label}
                </label>
              ))}
            </fieldset>
            <label className="checkbox">
              <input
                type="checkbox"
                checked={form.activo}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, activo: event.target.checked }))
                }
              />
              Usuario activo
            </label>
            <div className="row">
              <button type="submit" className="button">
                {editingId ? 'Guardar cambios' : 'Crear usuario'}
              </button>
              {editingId && (
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => {
                    setEditingId(null)
                    setForm(initialForm)
                  }}
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>

          <article className="card">
            <h3>Usuarios y permisos</h3>
            {loading && <p>Cargando usuarios...</p>}
            {!loading && users.length === 0 && <p>No hay usuarios registrados.</p>}
            {!loading && users.length > 0 && (
              <table>
                <thead>
                  <tr>
                    <th>Usuario</th>
                    <th>Rol</th>
                    <th>Estado</th>
                    <th>Permisos</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id}>
                      <td>
                        {user.nombre}
                        <br />
                        <small>@{user.username}</small>
                      </td>
                      <td>{user.role}</td>
                      <td>{user.activo ? 'Activo' : 'Inactivo'}</td>
                      <td>{user.permisos.join(', ')}</td>
                      <td>
                        <button
                          type="button"
                          className="link-button"
                          onClick={() => onEdit(user)}
                        >
                          Editar
                        </button>{' '}
                        <button
                          type="button"
                          className="link-button danger"
                          onClick={() => void onDelete(user.id)}
                        >
                          Eliminar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </article>
        </div>
      )}

      {activeTab === 'puntosVenta' && (
        <article className="card">
          <h3>Puntos de venta activos</h3>
          {loadingPosPoints && <p>Cargando puntos de venta...</p>}
          {!loadingPosPoints && (
            <table>
              <thead>
                <tr>
                  <th>Punto</th>
                  <th>Inicio activo</th>
                  <th>Total generado</th>
                  <th>Estado</th>
                  <th>Accion</th>
                </tr>
              </thead>
              <tbody>
                {posPoints
                  .filter((point) => point.activo)
                  .map((point) => (
                    <tr key={point.id}>
                      <td>{point.nombre}</td>
                      <td>{new Date(point.inicioActivo).toLocaleString()}</td>
                      <td>${point.totalGenerado.toFixed(2)}</td>
                      <td>Activo</td>
                      <td>
                        <button
                          type="button"
                          className="button secondary"
                          onClick={() => void closePoint(point)}
                        >
                          Cerrar punto de venta
                        </button>
                      </td>
                    </tr>
                  ))}
                {posPoints.filter((point) => point.activo).length === 0 && (
                  <tr>
                    <td colSpan={5}>No hay puntos de venta activos.</td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </article>
      )}
    </section>
  )
}
