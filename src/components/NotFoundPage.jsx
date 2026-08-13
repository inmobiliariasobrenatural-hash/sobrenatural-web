export default function NotFoundPage({ setPage }) {
  return (
    <div className="not-found-page">
      <div className="not-found-inner">
        <div className="not-found-code">404</div>
        <h1>Página no encontrada</h1>
        <p>La URL que visitaste no existe o ha cambiado.<br />Te llevamos de vuelta a inicio.</p>
        <div className="not-found-actions">
          <button className="btn btn-primary" onClick={() => setPage && setPage('home')}>
            Ir al inicio
          </button>
          <button className="btn btn-outline" onClick={() => setPage && setPage('buy')}>
            Ver propiedades
          </button>
        </div>
        <div className="not-found-links">
          <button className="not-found-link" onClick={() => setPage && setPage('sell')}>Publicar inmueble</button>
          <span>·</span>
          <button className="not-found-link" onClick={() => setPage && setPage('avaluo')}>Solicitar avalúo</button>
          <span>·</span>
          <button className="not-found-link" onClick={() => setPage && setPage('blog')}>Blog inmobiliario</button>
        </div>
      </div>
    </div>
  )
}
