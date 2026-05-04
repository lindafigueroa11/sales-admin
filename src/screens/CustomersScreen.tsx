import { useEffect, useState } from 'react'
import { customersService } from '@/domains/customers/services/customersService'
import type { Customer } from '@/domains/customers/types'
import type { FormEvent } from 'react'

const emptyForm = {
  nombre: '',
  telefono: '',
  email: '',
}

export function CustomersScreen() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [error, setError] = useState('')

  const loadCustomers = async () => {
    try {
      const data = await customersService.list()
      setCustomers(data)
      setError('')
    } catch {
      setError('No se pudo cargar clientes')
    }
  }

  useEffect(() => {
    let mounted = true
    customersService
      .list()
      .then((data) => {
        if (mounted) {
          setCustomers(data)
          setError('')
        }
      })
      .catch(() => {
        if (mounted) {
          setError('No se pudo cargar clientes')
        }
      })
    return () => {
      mounted = false
    }
  }, [])

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    try {
      if (editingId) {
        await customersService.update(editingId, form)
      } else {
        await customersService.create(form)
      }
      setEditingId(null)
      setForm(emptyForm)
      await loadCustomers()
    } catch {
      setError('No se pudo guardar el cliente')
    }
  }

  const onDelete = async (id: number) => {
    try {
      await customersService.remove(id)
      await loadCustomers()
    } catch {
      setError('No se pudo eliminar el cliente')
    }
  }

  const onEdit = (customer: Customer) => {
    setForm({
      nombre: customer.nombre,
      telefono: customer.telefono,
      email: customer.email,
    })
    setEditingId(customer.id ?? null)
  }

  return (
    <section>
      <h1>Clientes</h1>
      {error && <p className="error">{error}</p>}
      <form className="form card" onSubmit={onSubmit}>
        <h3>{editingId ? 'Editar cliente' : 'Nuevo cliente'}</h3>
        <label>
          Nombre
          <input
            value={form.nombre}
            onChange={(e) => setForm((prev) => ({ ...prev, nombre: e.target.value }))}
            required
          />
        </label>
        <label>
          Telefono
          <input
            value={form.telefono}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, telefono: e.target.value }))
            }
            required
          />
        </label>
        <label>
          Email
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
            required
          />
        </label>
        <button type="submit" className="button">
          Guardar
        </button>
      </form>
      <table>
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Telefono</th>
            <th>Email</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {customers.map((customer) => (
            <tr key={customer.id}>
              <td>{customer.nombre}</td>
              <td>{customer.telefono}</td>
              <td>{customer.email}</td>
              <td>
                <button
                  type="button"
                  className="link-button"
                  onClick={() => onEdit(customer)}
                >
                  Editar
                </button>{' '}
                <button
                  type="button"
                  className="link-button danger"
                  onClick={() => void onDelete(customer.id!)}
                >
                  Eliminar
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
