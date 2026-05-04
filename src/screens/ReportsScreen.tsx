import { useEffect, useMemo, useState } from 'react'
import { salesService } from '@/domains/sales/services/salesService'
import type { Sale } from '@/domains/sales/types'
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'

function defaultDateRange() {
  const now = new Date()
  const end = now.toISOString().slice(0, 10)
  const start = new Date(now)
  start.setDate(now.getDate() - 7)
  return { start: start.toISOString().slice(0, 10), end }
}

function timeToMinutes(value: string): number {
  const [hours, minutes] = value.split(':').map(Number)
  return hours * 60 + minutes
}

function buildAlphanumericId(seed: string): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let hash = 0
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0
  }
  let output = ''
  let current = hash || 123456789
  for (let i = 0; i < 10; i += 1) {
    current = (current * 1664525 + 1013904223) >>> 0
    output += chars[current % chars.length]
  }
  return output
}

function getTicketId(sale: Sale): string {
  const current = String(sale.id ?? '')
  if (/^[A-Za-z0-9]{10}$/.test(current)) {
    return current
  }
  return buildAlphanumericId(`${current}-${sale.fecha}`)
}

export function ReportsScreen() {
  const [sales, setSales] = useState<Sale[]>([])
  const [dateRange, setDateRange] = useState(defaultDateRange())
  const [hourRange, setHourRange] = useState({ start: '00:00', end: '23:59' })
  const [error, setError] = useState('')

  useEffect(() => {
    let mounted = true
    salesService
      .listSales()
      .then((data) => {
        if (mounted) {
          setSales(data)
          setError('')
        }
      })
      .catch(() => {
        if (mounted) {
          setError('No se pudieron cargar ventas para reportes')
        }
      })
    return () => {
      mounted = false
    }
  }, [])

  const filteredSales = useMemo(() => {
    const startDate = new Date(`${dateRange.start}T00:00:00`).getTime()
    const endDate = new Date(`${dateRange.end}T23:59:59`).getTime()
    const startMinutes = timeToMinutes(hourRange.start)
    const endMinutes = timeToMinutes(hourRange.end)

    return sales.filter((sale) => {
      const saleDateObject = new Date(sale.fecha)
      const saleDate = saleDateObject.getTime()
      if (saleDate < startDate || saleDate > endDate) {
        return false
      }

      const saleMinutes = saleDateObject.getHours() * 60 + saleDateObject.getMinutes()
      if (startMinutes <= endMinutes) {
        return saleMinutes >= startMinutes && saleMinutes <= endMinutes
      }
      return saleMinutes >= startMinutes || saleMinutes <= endMinutes
    })
  }, [sales, dateRange, hourRange])

  const total = filteredSales.reduce((acc, sale) => acc + sale.total, 0)

  const downloadPdf = () => {
    const doc = new jsPDF()
    const generatedAt = new Date().toLocaleString()
    doc.setFontSize(16)
    doc.text('Reporte de ventas', 14, 16)
    doc.setFontSize(10)
    doc.text(`Generado: ${generatedAt}`, 14, 24)
    doc.text(`Fecha: ${dateRange.start} a ${dateRange.end}`, 14, 30)
    doc.text(`Hora: ${hourRange.start} a ${hourRange.end}`, 14, 36)
    doc.text(`Ventas: ${filteredSales.length}`, 14, 42)
    doc.text(`Total: $${total.toFixed(2)}`, 14, 48)

    autoTable(doc, {
      startY: 54,
      head: [['Fecha', 'Metodo', 'Total']],
      body: filteredSales.map((sale) => [
        new Date(sale.fecha).toLocaleString(),
        sale.metodoPago,
        `$${sale.total.toFixed(2)}`,
      ]),
      styles: { fontSize: 9 },
      headStyles: { fillColor: [37, 99, 235] },
    })

    doc.save(`reporte-ventas-${dateRange.start}-${dateRange.end}.pdf`)
  }

  const downloadTicketPdf = (sale: Sale) => {
    const ticketId = getTicketId(sale)
    const doc = new jsPDF({
      unit: 'mm',
      format: [80, 180],
    })
    doc.setFontSize(14)
    doc.text('Ticket de venta', 8, 10)
    doc.setFontSize(9)
    doc.text(`ID: ${ticketId}`, 8, 16)
    doc.text(`Fecha: ${new Date(sale.fecha).toLocaleString()}`, 8, 21)
    doc.text(`Metodo: ${sale.metodoPago}`, 8, 26)

    autoTable(doc, {
      startY: 30,
      head: [['Producto', 'Cant', 'Subt']],
      body: sale.items.map((item) => [
        item.nombre,
        String(item.cantidad),
        `$${item.subtotal.toFixed(2)}`,
      ]),
      styles: { fontSize: 8, cellPadding: 1.5 },
      margin: { left: 6, right: 6 },
    })

    const finalY = (doc as jsPDF & { lastAutoTable?: { finalY?: number } }).lastAutoTable
      ?.finalY
    const y = (finalY ?? 30) + 7
    doc.setFontSize(10)
    doc.text(`TOTAL: $${sale.total.toFixed(2)}`, 8, y)
    doc.save(`ticket-${ticketId}.pdf`)
  }

  return (
    <section>
      <h1>Reportes</h1>
      {error && <p className="error">{error}</p>}
      <div className="row card">
        <label>
          Desde
          <input
            type="date"
            value={dateRange.start}
            onChange={(e) =>
              setDateRange((prev) => ({ ...prev, start: e.target.value }))
            }
          />
        </label>
        <label>
          Hasta
          <input
            type="date"
            value={dateRange.end}
            onChange={(e) => setDateRange((prev) => ({ ...prev, end: e.target.value }))}
          />
        </label>
        <label>
          Hora desde
          <input
            type="time"
            value={hourRange.start}
            onChange={(e) =>
              setHourRange((prev) => ({ ...prev, start: e.target.value }))
            }
          />
        </label>
        <label>
          Hora hasta
          <input
            type="time"
            value={hourRange.end}
            onChange={(e) => setHourRange((prev) => ({ ...prev, end: e.target.value }))}
          />
        </label>
      </div>

      <article className="card">
        <p>
          <strong>Ventas en rango:</strong> {filteredSales.length}
        </p>
        <p>
          <strong>Total vendido:</strong> ${total.toFixed(2)}
        </p>
        <button
          type="button"
          className="button"
          disabled={filteredSales.length === 0}
          onClick={downloadPdf}
        >
          Descargar PDF
        </button>
      </article>

      <table>
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Ticket ID</th>
            <th>Metodo</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {filteredSales.map((sale) => (
            <tr key={sale.id}>
              <td>{new Date(sale.fecha).toLocaleString()}</td>
              <td>{getTicketId(sale)}</td>
              <td>{sale.metodoPago}</td>
              <td>
                ${sale.total.toFixed(2)}{' '}
                <button
                  type="button"
                  className="icon-button report-download"
                  title="Descargar ticket PDF"
                  onClick={() => downloadTicketPdf(sale)}
                >
                  ↓
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
