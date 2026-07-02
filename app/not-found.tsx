export default function NotFound() {
  return (
    <main className="not-found-page">
      <section className="card not-found-card">
        <p className="login-kicker">Error 404</p>
        <h1>Página no encontrada</h1>
        <p className="hint">
          La ruta solicitada no existe o no tienes permisos para visualizarla.
        </p>
      </section>
    </main>
  )
}
