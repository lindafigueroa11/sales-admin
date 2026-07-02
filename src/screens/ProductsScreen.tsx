import { useEffect, useState } from 'react'
import { productsService } from '@/domains/products/services/productsService'
import type { Product } from '@/domains/products/types'
import type { FormEvent } from 'react'

const emptyForm = {
  nombre: '',
  categoria: '',
  precio: 0,
  disponible: true,
}

export function ProductsScreen() {
  const [products, setProducts] = useState<Product[]>([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState<Omit<Product, 'id'> | null>(null)
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadProducts = async () => {
    try {
      const data = await productsService.list()
      setProducts(data)
      setError('')
    } catch {
      setError('No se pudieron cargar productos')
    }
  }

  useEffect(() => {
    let mounted = true
    productsService
      .list()
      .then((data) => {
        if (mounted) {
          setProducts(data)
          setError('')
        }
      })
      .catch(() => {
        if (mounted) {
          setError('No se pudieron cargar productos')
        }
      })
    return () => {
      mounted = false
    }
  }, [])

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!form.nombre.trim() || !form.categoria.trim()) {
      setError('Nombre y categoria son obligatorios')
      return
    }
    if (form.precio < 0) {
      setError('El precio no puede ser negativo')
      return
    }

    try {
      await productsService.create({
        ...form,
        nombre: form.nombre.trim(),
        categoria: form.categoria.trim(),
      })
      setForm(emptyForm)
      setSuccess('Producto creado')
      setError('')
      await loadProducts()
    } catch {
      setError('No se pudo guardar el producto')
    }
  }

  const onEdit = (product: Product) => {
    setEditingId(product.id)
    setDraft({
      nombre: product.nombre,
      categoria: product.categoria,
      precio: product.precio,
      disponible: product.disponible,
    })
    setError('')
    setSuccess('')
  }

  const cancelEdit = () => {
    setEditingId(null)
    setDraft(null)
  }

  const saveEdit = async (id: string) => {
    if (!draft) return
    if (!draft.nombre.trim() || !draft.categoria.trim()) {
      setError('Nombre y categoria son obligatorios')
      return
    }
    if (draft.precio < 0) {
      setError('El precio no puede ser negativo')
      return
    }

    try {
      await productsService.update(id, {
        ...draft,
        nombre: draft.nombre.trim(),
        categoria: draft.categoria.trim(),
      })
      setSuccess('Producto actualizado')
      setError('')
      cancelEdit()
      await loadProducts()
    } catch {
      setError('No se pudo actualizar el producto')
    }
  }

  const onDelete = async (id: string) => {
    try {
      await productsService.remove(id)
      if (editingId === id) {
        cancelEdit()
      }
      setSuccess('Producto eliminado')
      setError('')
      await loadProducts()
    } catch {
      setError('No se pudo eliminar el producto')
    }
  }

  const filteredProducts = products.filter((product) =>
    `${product.nombre} ${product.categoria}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  )

  return (
    <section>
      <header className="page-header">
        <h1>Productos</h1>
        <p className="muted">Administra catalogo, precios y disponibilidad.</p>
      </header>
      {error && <p className="error">{error}</p>}
      {success && <p className="success">{success}</p>}
      <form className="form card" onSubmit={onSubmit}>
        <h3>Nuevo producto</h3>
        <label>
          Nombre
          <input
            value={form.nombre}
            onChange={(e) => setForm((prev) => ({ ...prev, nombre: e.target.value }))}
            required
          />
        </label>
        <label>
          Categoria
          <input
            value={form.categoria}
            onChange={(e) => setForm((prev) => ({ ...prev, categoria: e.target.value }))}
            required
          />
        </label>
        <label>
          Precio
          <input
            type="number"
            min="0"
            step="0.01"
            value={form.precio}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, precio: Number(e.target.value) }))
            }
            required
          />
        </label>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={form.disponible}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, disponible: e.target.checked }))
            }
          />
          Disponible
        </label>
        <button type="submit" className="button">
          Guardar
        </button>
      </form>
      <div className="toolbar">
        <input
          placeholder="Buscar por nombre o categoria"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>

      <table className="products-table">
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Categoria</th>
            <th>Precio</th>
            <th>Disponible</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {filteredProducts.map((product) => {
            const isEditing = editingId === product.id && !!draft
            return (
              <tr key={product.id}>
                <td>
                  {isEditing ? (
                    <input
                      value={draft.nombre}
                      onChange={(event) =>
                        setDraft((prev) =>
                          prev ? { ...prev, nombre: event.target.value } : prev,
                        )
                      }
                    />
                  ) : (
                    product.nombre
                  )}
                </td>
                <td>
                  {isEditing ? (
                    <input
                      value={draft.categoria}
                      onChange={(event) =>
                        setDraft((prev) =>
                          prev ? { ...prev, categoria: event.target.value } : prev,
                        )
                      }
                    />
                  ) : (
                    product.categoria
                  )}
                </td>
                <td>
                  {isEditing ? (
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={draft.precio}
                      onChange={(event) =>
                        setDraft((prev) =>
                          prev
                            ? { ...prev, precio: Number(event.target.value) }
                            : prev,
                        )
                      }
                    />
                  ) : (
                    `$${product.precio.toFixed(2)}`
                  )}
                </td>
                <td>
                  {isEditing ? (
                    <label className="checkbox">
                      <input
                        type="checkbox"
                        checked={draft.disponible}
                        onChange={(event) =>
                          setDraft((prev) =>
                            prev
                              ? { ...prev, disponible: event.target.checked }
                              : prev,
                          )
                        }
                      />
                      {draft.disponible ? 'Si' : 'No'}
                    </label>
                  ) : product.disponible ? (
                    'Si'
                  ) : (
                    'No'
                  )}
                </td>
                <td>
                  {isEditing ? (
                    <>
                      <button
                        type="button"
                        className="link-button"
                        onClick={() => void saveEdit(product.id)}
                      >
                        Guardar
                      </button>{' '}
                      <button
                        type="button"
                        className="link-button danger"
                        onClick={cancelEdit}
                      >
                        Cancelar
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="link-button"
                        onClick={() => onEdit(product)}
                      >
                        Editar
                      </button>{' '}
                      <button
                        type="button"
                        className="link-button danger"
                        onClick={() => void onDelete(product.id)}
                      >
                        Eliminar
                      </button>
                    </>
                  )}
                </td>
              </tr>
            )
          })}
          {filteredProducts.length === 0 && (
            <tr>
              <td colSpan={5}>No hay productos para la busqueda actual.</td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  )
}
