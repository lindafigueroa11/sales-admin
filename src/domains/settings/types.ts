export interface Settings {
  id: number
  nombreLocal: string
  impuesto: number
  metodosPagoHabilitados: string[]
  moneda?: string
  zonaHoraria?: string
}
