const TILES = [
  {
    id: 101,
    title: 'Para propietarios',
    body: 'Guía para vender o arrendar tu inmueble con Grupo Sobrenatural: avalúo, fotografía profesional, publicación en +20 portales y cierre seguro.',
    cta: 'Ver guía completa →',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 9 12 2l9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <path d="M9 22V12h6v10" />
      </svg>
    )
  },
  {
    id: 102,
    title: 'Conoce Grupo Sobrenatural',
    body: '"Expertos en el sector inmobiliario, con valores y principios de integridad." Nuestra historia, misión y equipo.',
    cta: 'Nuestra historia →',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 6v6l4 2" />
      </svg>
    )
  },
  {
    id: 103,
    title: 'Tendencias del mercado 2026',
    body: 'Análisis del mercado samario: precios por zona, rentabilidad y oportunidades de inversión en el Caribe colombiano.',
    cta: 'Leer análisis →',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 3v18h18" />
        <path d="M7 14l4-4 4 4 5-5" />
      </svg>
    )
  }
]

export default function InfoTiles({ setPage }) {
  const goArticle = (id) => {
    sessionStorage.setItem('sn_blog_article_id', String(id))
    if (setPage) setPage('blog')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <section style={{ background: 'var(--bg-soft)' }}>
      <div className="container">
        <div className="section-head">
          <div>
            <h2>Recursos de Grupo Sobrenatural</h2>
            <p>Guías, análisis y todo lo que necesitas saber sobre el mercado inmobiliario samario.</p>
          </div>
        </div>
        <div className="info-grid">
          {TILES.map((t) => (
            <div
              className="info info-clickable"
              key={t.id}
              role="button"
              tabIndex={0}
              onClick={() => goArticle(t.id)}
              onKeyDown={(e) => e.key === 'Enter' && goArticle(t.id)}
            >
              <div className="ico">{t.icon}</div>
              <h3>{t.title}</h3>
              <p>{t.body}</p>
              <span className="more">{t.cta}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
