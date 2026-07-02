export interface Product {
  id: string
  sku?: string
  codigoBarras?: string
  nombre: string
  categoria: string
  costo?: number
  precio: number
  impuesto?: number
  unidad?: string
  disponible: boolean
}
