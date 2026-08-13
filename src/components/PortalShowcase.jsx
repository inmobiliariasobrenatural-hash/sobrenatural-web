const PORTALS = [
  { name: 'Fincaraíz',      logo: '/imagenes/fincaraiz.webp' },
  { name: 'Metrocuadrado',  logo: '/imagenes/logo_og.png' },
  { name: 'MercadoLibre',   logo: '/imagenes/mercado-libre-1.jpg' },
  { name: 'Properati',      logo: '/imagenes/favicon-properati-512.png' },
  { name: 'OLX',            logo: '/imagenes/OLX_2019.svg.png' },
  { name: 'Wasi',           logo: '/imagenes/wasi_logo.jpg' },
  { name: 'Ciencuadras',    logo: '/imagenes/ciencuadras.png' },
  { name: 'Clasificados',   logo: '/imagenes/clasflogo.png' },
  { name: 'Trova',          logo: '/imagenes/Trovit_logo.svg.png' },
  { name: 'Encuentra24',    logo: '/imagenes/encuentra24.webp' },
  { name: 'Nuroa',          logo: '/imagenes/nuroa-logo.svg' },
  { name: 'Luxury Estate',  logo: '/imagenes/luxuryestate-desktop.svg' },
  { name: 'Punto Propiedad',logo: '/imagenes/PUNTO-PROPIEDAD.png' },
  { name: 'Clasificados M', logo: '/imagenes/logo-clasificados-m.svg' },
]

// Compact version: static logo grid for use inside SellPage left column
function PortalCompact() {
  const show = PORTALS.slice(0, 8)
  return (
    <div className="portal-compact-grid">
      {show.map((p, i) => (
        <div key={i} className="portal-compact-item" title={p.name}>
          <img src={p.logo} alt={p.name} className="portal-compact-logo" loading="lazy" />
        </div>
      ))}
      <div className="portal-compact-more">+12 más</div>
    </div>
  )
}

export default function PortalShowcase({ compact } = {}) {
  if (compact) return <PortalCompact />

  // Duplicate for infinite scroll effect
  const allPortals = [...PORTALS, ...PORTALS]

  return (
    <section className="portal-carousel-section">
      <div className="portal-carousel-header">
        <h2 className="portal-carousel-title">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#145bad" strokeWidth="2" style={{marginRight:'8px',verticalAlign:'middle'}}>
            <circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/>
            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
          </svg>
          Tu inmueble publicado GRATIS en más de 20 portales
        </h2>
        <p className="portal-carousel-sub">Sin costo adicional · Mayor visibilidad · Más compradores y arrendatarios</p>
      </div>
      <div className="portal-carousel-track-wrap">
        <div className="portal-carousel-track">
          {allPortals.map((p, i) => (
            <div key={i} className="portal-carousel-item">
              <img src={p.logo} alt={p.name} className="portal-carousel-logo" loading="lazy" />
              <span className="portal-carousel-name">{p.name}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="portal-carousel-cta">
        <span className="portal-cta-badge">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="#22c55e" stroke="none"><path d="M20 6L9 17l-5-5"/></svg>
          Sin costo
        </span>
        <span className="portal-cta-badge">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="#22c55e" stroke="none"><path d="M20 6L9 17l-5-5"/></svg>
          +20 portales
        </span>
        <span className="portal-cta-badge">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="#22c55e" stroke="none"><path d="M20 6L9 17l-5-5"/></svg>
          Asesoría incluida
        </span>
        <span className="portal-cta-badge">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="#22c55e" stroke="none"><path d="M20 6L9 17l-5-5"/></svg>
          Fotos profesionales
        </span>
      </div>
    </section>
  )
}
