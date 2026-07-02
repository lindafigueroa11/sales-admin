export interface InventoryItem {
  id: string
  productId: string
  sku?: string
  nombre: string
  stockActual: number
  stockMinimo: number
}

export interface InventoryMovement {
  id: string
  productId: string
  producto: string
  tipo: string
  cantidad: number
  stockAnterior: number
  stockNuevo: number
  motivo: string
  usuario: string
  fecha: string
}
