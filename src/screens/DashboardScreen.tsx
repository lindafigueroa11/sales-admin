import { useEffect, useMemo, useState } from 'react'
import { inventoryService } from '@/domains/inventory/services/inventoryService'
import { ordersService } from '@/domains/orders/services/ordersService'
import { productsService } from '@/domains/products/services/productsService'
import { salesService } from '@/domains/sales/services/salesService'
import type { InventoryItem } from '@/domains/inventory/types'
import type { Order } from '@/domains/orders/types'
import type { Product } from '@/domains/products/types'
import type { Sale } from '@/domains/sales/types'

interface ChartDatum {
  label: string
  value: number
  suffix?: string
}

async function loadDashboardResource<T>(
  request: () => Promise<T[]>,
): Promise<{ data: T[]; failed: boolean }> {
  try {
    return { data: await request(), failed: false }
  } catch {
    return { data: [], failed: true }
  }
}

function HorizontalBarChart({
  title,
  data,
}: {
  title: string
  data: ChartDatum[]
}) {
  const maxValue = Math.max(...data.map((item) => item.value), 1)
  return (
    <article className="card chart-card">
      <h3>{title}</h3>
      {data.length === 0 && <p>Sin datos para mostrar.</p>}
      {data.length > 0 && (
        <ul className="chart-list">
          {data.map((item) => (
            <li key={item.label}>
              <div className="chart-row-head">
                <span>{item.label}</span>
                <strong>
                  {item.value}
                  {item.suffix ?? ''}
                </strong>
              </div>
              <div className="bar-track">
                <div
                  className="bar-fill"
                  style={{ width: `${(item.value / maxValue) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}

function PieChart({
  title,
  data,
}: {
  title: string
  data: ChartDatum[]
}) {
  const colors = ['#2563eb', '#16a34a', '#f59e0b', '#dc2626', '#7c3aed']
  const total = data.reduce((acc, item) => acc + item.value, 0)
  const safeTotal = total > 0 ? total : 1
  const gradientResult = data.reduce(
    (acc, item, idx) => {
      const start = (acc.running / safeTotal) * 100
      const nextRunning = acc.running + item.value
      const end = (nextRunning / safeTotal) * 100
      acc.stops.push(`${colors[idx % colors.length]} ${start}% ${end}%`)
      return { running: nextRunning, stops: acc.stops }
    },
    { running: 0, stops: [] as string[] },
  )
  const gradientStops = gradientResult.stops.join(', ')

  return (
    <article className="card chart-card">
      <h3>{title}</h3>
      {data.length === 0 || total === 0 ? (
        <p>Sin datos para mostrar.</p>
      ) : (
        <div className="pie-chart-wrap">
          <div
            className="pie-chart"
            style={{ background: `conic-gradient(${gradientStops})` }}
          >
            <span>{total.toFixed(0)}</span>
          </div>
          <ul className="pie-legend">
            {data.map((item, idx) => (
              <li key={item.label}>
                <span
                  className="dot"
                  style={{ background: colors[idx % colors.length] }}
                />
                <span>{item.label}</span>
                <strong>{item.value.toFixed(0)}</strong>
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  )
}

function HistogramChart({
  title,
  data,
}: {
  title: string
  data: ChartDatum[]
}) {
  const maxValue = Math.max(...data.map((item) => item.value), 1)
  return (
    <article className="card chart-card">
      <h3>{title}</h3>
      {data.length === 0 ? (
        <p>Sin datos para mostrar.</p>
      ) : (
        <div className="histogram-wrap">
          {data.map((item) => (
            <div key={item.label} className="histogram-item">
              <div className="histogram-value">{item.value.toFixed(0)}</div>
              <div className="histogram-track">
                <div
                  className="histogram-fill"
                  style={{ height: `${(item.value / maxValue) * 100}%` }}
                />
              </div>
              <div className="histogram-label">{item.label}</div>
            </div>
          ))}
        </div>
      )}
    </article>
  )
}

export function DashboardScreen() {
  const [sales, setSales] = useState<Sale[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [inventory, setInventory] = useState<InventoryItem[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [warning, setWarning] = useState('')

  useEffect(() => {
    let mounted = true

    Promise.all([
      loadDashboardResource(salesService.listSales),
      loadDashboardResource(ordersService.list),
      loadDashboardResource(inventoryService.list),
      loadDashboardResource(productsService.list),
    ]).then(([salesResult, ordersResult, inventoryResult, productsResult]) => {
      if (!mounted) return

      setSales(salesResult.data)
      setOrders(ordersResult.data)
      setInventory(inventoryResult.data)
      setProducts(productsResult.data)

      const hasFailures = [
        salesResult,
        ordersResult,
        inventoryResult,
        productsResult,
      ].some((result) => result.failed)

      setWarning(
        hasFailures
          ? 'Algunos datos no estuvieron disponibles; se muestran indicadores parciales.'
          : '',
      )
      setLoading(false)
    })

    return () => {
      mounted = false
    }
  }, [])

  const summary = useMemo(() => {
    const now = new Date()
    const todayIso = now.toISOString().slice(0, 10)
    const salesToday = sales.filter((sale) => sale.fecha.slice(0, 10) === todayIso)
    const ventasHoy = salesToday.reduce((acc, sale) => acc + sale.total, 0)
    const ticketsHoy = salesToday.length
    const ticketPromedio = ticketsHoy > 0 ? ventasHoy / ticketsHoy : 0
    const pedidosPendientes = orders.filter(
      (order) => order.estado === 'activo' || order.estado === 'preparacion',
    ).length
    return { ventasHoy, ticketsHoy, ticketPromedio, pedidosPendientes }
  }, [orders, sales])

  const ventasChart = useMemo(() => {
    const byMethod = new Map<string, number>()
    sales.forEach((sale) => {
      const current = byMethod.get(sale.metodoPago) ?? 0
      byMethod.set(sale.metodoPago, current + sale.total)
    })
    return [...byMethod.entries()]
      .map(([label, value]) => ({ label, value: Number(value.toFixed(2)), suffix: '' }))
      .sort((a, b) => b.value - a.value)
  }, [sales])

  const pedidosChart = useMemo(() => {
    const byStatus = new Map<string, number>()
    orders.forEach((order) => {
      byStatus.set(order.estado, (byStatus.get(order.estado) ?? 0) + 1)
    })
    return [...byStatus.entries()]
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
  }, [orders])

  const inventarioChart = useMemo(() => {
    const totalItems = inventory.length
    const lowStock = inventory.filter(
      (item) => item.stockActual <= item.stockMinimo,
    ).length
    const normalStock = Math.max(0, totalItems - lowStock)
    return [
      { label: 'Stock normal', value: normalStock },
      { label: 'Bajo stock', value: lowStock },
    ]
  }, [inventory])

  const productosChart = useMemo(() => {
    const soldByProductId = new Map<string, number>()
    sales.forEach((sale) => {
      sale.items.forEach((item) => {
        const key = String(item.productId)
        soldByProductId.set(key, (soldByProductId.get(key) ?? 0) + item.cantidad)
      })
    })
    return [...soldByProductId.entries()]
      .map(([productId, cantidad]) => ({
        label:
          products.find((product) => String(product.id) === productId)?.nombre ??
          `Producto ${productId}`,
        value: cantidad,
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5)
  }, [sales, products])

  const ventasLast7DaysHistogram = useMemo(() => {
    const today = new Date()
    const days: Array<{ key: string; short: string }> = []
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(today)
      d.setDate(today.getDate() - i)
      days.push({
        key: d.toISOString().slice(0, 10),
        short: d.toLocaleDateString(undefined, { weekday: 'short' }),
      })
    }
    return days.map((day) => {
      const total = sales
        .filter((sale) => sale.fecha.slice(0, 10) === day.key)
        .reduce((acc, sale) => acc + sale.total, 0)
      return { label: day.short, value: Number(total.toFixed(2)) }
    })
  }, [sales])

  const insights = useMemo(() => {
    const totalSales = sales.reduce((acc, sale) => acc + sale.total, 0)
    const avgTicket = sales.length > 0 ? totalSales / sales.length : 0

    const hourMap = new Map<number, number>()
    sales.forEach((sale) => {
      const hour = new Date(sale.fecha).getHours()
      hourMap.set(hour, (hourMap.get(hour) ?? 0) + sale.total)
    })
    const peakHourEntry = [...hourMap.entries()].sort((a, b) => b[1] - a[1])[0]
    const peakHour = peakHourEntry ? `${peakHourEntry[0]}:00` : 'N/D'

    const deliveredOrders = orders.filter((order) => order.estado === 'entregado').length
    const deliveryRate = orders.length ? (deliveredOrders / orders.length) * 100 : 0

    const lowStock = inventory.filter((item) => item.stockActual <= item.stockMinimo).length
    const riskRate = inventory.length ? (lowStock / inventory.length) * 100 : 0

    const bestMethod = ventasChart[0]?.label ?? 'N/D'

    return [
      `Ticket promedio historico: $${avgTicket.toFixed(2)}`,
      `Hora pico de ventas: ${peakHour}`,
      `Estado dominante de pedidos entregados: ${deliveryRate.toFixed(1)}%`,
      `Riesgo de inventario bajo: ${riskRate.toFixed(1)}%`,
      `Metodo de pago con mayor ingreso: ${bestMethod}`,
    ]
  }, [inventory, orders, sales, ventasChart])

  return (
    <section className="dashboard-page">
      <header className="page-header dashboard-header">
        <h1>Dashboard</h1>
        <p className="muted">
          Vista general de ventas, operacion e inventario en tiempo real.
        </p>
      </header>
      {loading && <p className="card loading-inline">Cargando indicadores...</p>}
      {warning && <p className="warning card">{warning}</p>}

      {!loading && (
        <>
          <div className="kpi-grid">
            <article className="card kpi-card">
              <p className="kpi-label">Ventas del dia</p>
              <p className="kpi-value">${summary.ventasHoy.toFixed(2)}</p>
              <p className="kpi-foot">Ingreso acumulado de hoy</p>
            </article>
            <article className="card kpi-card">
              <p className="kpi-label">Tickets del dia</p>
              <p className="kpi-value">{summary.ticketsHoy}</p>
              <p className="kpi-foot">Cantidad de ventas registradas</p>
            </article>
            <article className="card kpi-card">
              <p className="kpi-label">Ticket promedio</p>
              <p className="kpi-value">${summary.ticketPromedio.toFixed(2)}</p>
              <p className="kpi-foot">Promedio por ticket del dia</p>
            </article>
            <article className="card kpi-card">
              <p className="kpi-label">Pedidos pendientes</p>
              <p className="kpi-value">{summary.pedidosPendientes}</p>
              <p className="kpi-foot">Pendientes de preparar o entregar</p>
            </article>
          </div>

          <div className="dashboard-charts-grid">
            <PieChart title="Ventas por metodo de pago" data={ventasChart} />
            <PieChart title="Pedidos por estado" data={pedidosChart} />
            <PieChart title="Inventario por condicion" data={inventarioChart} />
            <HistogramChart
              title="Histograma de ventas ultimos 7 dias"
              data={ventasLast7DaysHistogram}
            />
            <HorizontalBarChart title="Productos mas vendidos" data={productosChart} />
          </div>

          <article className="card insights-card">
            <h3>Analisis relevante</h3>
            <ul className="insights-list">
              {insights.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>
        </>
      )}
    </section>
  )
}
