import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/infrastructure/auth/session'

export const dynamic = 'force-dynamic'

const features = [
  {
    title: 'Ventas sin friccion',
    text: 'Punto de venta rapido, tickets, metodos de pago y cierre operativo en una sola vista.',
  },
  {
    title: 'Inventario inteligente',
    text: 'Alertas de bajo stock, movimientos y sugerencias de reabastecimiento antes de perder ventas.',
  },
  {
    title: 'Decision con datos',
    text: 'Dashboard con ingresos, ticket promedio, productos top y comportamiento comercial.',
  },
]

const metrics = [
  ['+32%', 'visibilidad operativa'],
  ['24/7', 'datos disponibles'],
  ['1 panel', 'ventas e inventario'],
]

export default async function RootPage() {
  const user = await getCurrentUser()
  if (user) redirect('/dashboard')

  return (
    <main className="landing-page">
      <header className="landing-header">
        <Link href="/" className="landing-brand" aria-label="SalesAdmin Pro">
          <span className="landing-logo" aria-hidden>
            <span />
            <span />
            <span />
            <span />
          </span>
          <strong>SalesAdmin Pro</strong>
        </Link>
        <nav className="landing-nav" aria-label="Navegacion publica">
          <a href="#features">Funciones</a>
          <a href="#dashboard">Dashboard</a>
          <a href="#benefits">Beneficios</a>
        </nav>
        <div className="landing-actions">
          <Link className="landing-link" href="/login">Log in</Link>
          <Link className="landing-button" href="/signup">Sign up</Link>
        </div>
      </header>

      <section className="landing-hero">
        <div className="landing-hero-copy">
          <p className="landing-kicker">Administracion moderna para retail</p>
          <h1>Controla ventas, inventario y crecimiento desde un solo lugar.</h1>
          <p className="landing-lead">
            Una plataforma administrativa clara, veloz y lista para equipos que necesitan vender,
            reabastecer y tomar decisiones sin perder energia en tareas repetitivas.
          </p>
          <div className="landing-hero-actions">
            <Link className="landing-button landing-button-lg" href="/signup">
              Crear cuenta
            </Link>
            <Link className="landing-button landing-button-ghost landing-button-lg" href="/login">
              Entrar al panel
            </Link>
          </div>
          <div className="landing-trust-row" aria-label="Metricas destacadas">
            {metrics.map(([value, label]) => (
              <span key={label}>
                <strong>{value}</strong>
                {label}
              </span>
            ))}
          </div>
        </div>

        <div className="landing-visual" id="dashboard" aria-label="Vista previa del dashboard">
          <div className="landing-window">
            <div className="landing-window-bar">
              <span />
              <span />
              <span />
            </div>
            <div className="landing-dashboard-grid">
              <div className="landing-panel landing-panel-main">
                <small>Ingresos mensuales</small>
                <strong>$742,350</strong>
                <div className="landing-chart">
                  <i style={{ height: '26%' }} />
                  <i style={{ height: '42%' }} />
                  <i style={{ height: '38%' }} />
                  <i style={{ height: '58%' }} />
                  <i style={{ height: '74%' }} />
                  <i style={{ height: '66%' }} />
                  <i style={{ height: '88%' }} />
                </div>
              </div>
              <div className="landing-panel">
                <small>Stock bajo</small>
                <strong>28</strong>
                <span className="landing-pill warning">Reabastecer</span>
              </div>
              <div className="landing-panel">
                <small>Ventas del dia</small>
                <strong>156</strong>
                <span className="landing-pill success">+9.1%</span>
              </div>
              <div className="landing-panel landing-products-preview">
                <small>Productos activos</small>
                <strong>212</strong>
                <div>
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-section" id="features">
        <div className="landing-section-head">
          <p className="landing-kicker">Funciones clave</p>
          <h2>Todo lo que una tienda necesita para operar con claridad.</h2>
        </div>
        <div className="landing-feature-grid">
          {features.map((feature, index) => (
            <article className="landing-feature-card" key={feature.title}>
              <span>{String(index + 1).padStart(2, '0')}</span>
              <h3>{feature.title}</h3>
              <p>{feature.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="landing-benefits" id="benefits">
        <div>
          <p className="landing-kicker">Menos rutina, mas control</p>
          <h2>Reduce perdidas de tiempo con flujos simples y automatizables.</h2>
        </div>
        <ul>
          <li>Catalogo de productos centralizado.</li>
          <li>Inventario con minimos y movimientos.</li>
          <li>Ordenes de compra sugeridas por demanda.</li>
          <li>Reportes para decidir con datos reales.</li>
        </ul>
      </section>

      <footer className="landing-footer">
        <div>
          <strong>SalesAdmin Pro</strong>
          <p>Administracion comercial minimalista para negocios modernos.</p>
        </div>
        <div>
          <Link href="/login">Log in</Link>
          <Link href="/signup">Sign up</Link>
        </div>
      </footer>
    </main>
  )
}
