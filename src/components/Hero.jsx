import { useState, useMemo } from 'react'

const PLACEHOLDERS = {
  buy:       'Busca por zona, barrio, nombre o referencia...',
  rent:      'Apartamentos, casas en alquiler por zona...',
  proyectos: 'Busca por nombre, zona o tipo de proyecto...',
  sell:      'Dirección del inmueble que quieres vender',
}

const TABS = [
  { key: 'buy',       label: 'Comprar' },
  { key: 'rent',      label: 'Alquiler' },
  { key: 'proyectos', label: 'Proyectos' },
  { key: 'sell',      label: 'Vender' },
]

// Número mínimo de garantía para el stat de inmuebles (piso de marketing)
const FLOOR_LISTINGS = 100

export default function Hero({ setPage, userListings = [] }) {
  const [tab, setTab] = useState('buy')
  const [q, setQ] = useState('')

  // Conteo real de inmuebles aprobados; muestra el máximo entre el real y el piso
  const listingsCount = useMemo(() => {
    const approved = userListings.filter(l => l.estado === 'aprobado' || l._source === 'wasi').length
    return Math.max(approved, FLOOR_LISTINGS)
  }, [userListings])

  const selectTab = (t) => {
    setTab(t.key)
  }

  const doSearch = () => {
    const trimmed = q.trim()
    if (trimmed && (tab === 'buy' || tab === 'rent' || tab === 'proyectos')) {
      sessionStorage.setItem('sn_search_q', trimmed)
    }
    if (setPage) {
      if (tab === 'buy')            setPage('buy')
      else if (tab === 'rent')      setPage('rent')
      else if (tab === 'proyectos') setPage('proyectos')
      else if (tab === 'sell')      setPage('sell')
      else setPage('buy')
    }
  }

  return (
    <section className="hero">
      {/* Video background */}
      <div className="hero-video-wrap">
        <video
          className="hero-video"
          autoPlay
          muted
          loop
          playsInline
          poster="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1920&q=80"
        >
          {/* User should place their video at /public/hero-video.mp4 */}
          <source src="/hero-video.mp4" type="video/mp4" />
        </video>
        <div className="hero-video-overlay" />
      </div>
      <div className="container">
        <div className="hero-strap">
          <span>Confianza · Experiencia local · Santa Marta</span><span className="dot">•</span>
          <span>Confianza · Experiencia local · Santa Marta</span><span className="dot">•</span>
          <span>Confianza · Experiencia local · Santa Marta</span>
        </div>
        <h1>La propiedad ideal en Santa Marta, sin perder tiempo.</h1>
        <p className="lead">
          Compra, arrienda o vende con asesores locales, inmuebles verificados y acompañamiento profesional de inicio a cierre.
        </p>

        <div className="search-card">
          <div className="tabs" role="tablist">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={tab === t.key}
                className={tab === t.key ? 'active' : ''}
                onClick={() => selectTab(t)}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === 'sell' ? (
            /* Pestaña Vender: sin buscador, solo CTA directo */
            <div className="search-row search-row-sell">
              <p className="hero-sell-hint">
                Publica tu inmueble gratis y llega a +20 portales inmobiliarios. Nuestros asesores te acompañan en todo el proceso.
              </p>
              <button type="button" className="btn-search" onClick={() => setPage && setPage('sell')}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M12 5v14M5 12h14"/></svg>
                Publicar mi inmueble
              </button>
            </div>
          ) : tab === 'proyectos' ? (
            /* Pestaña Proyectos: buscador + accesos rápidos por tipo */
            <div>
              <div className="search-row">
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && doSearch()}
                  placeholder={PLACEHOLDERS.proyectos}
                  aria-label="Buscar proyecto de obra nueva"
                />
                <button type="button" className="btn-search" onClick={doSearch}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" />
                  </svg>
                  Buscar ahora
                </button>
              </div>
              <div className="hero-proj-pills">
                {['Apartamento','Casa','Apartaestudio','Finca / Parcela'].map(tipo => (
                  <button
                    key={tipo}
                    type="button"
                    className="hero-proj-pill"
                    onClick={() => {
                      sessionStorage.setItem('sn_search_q', tipo)
                      setPage && setPage('proyectos')
                      window.scrollTo({ top: 0, behavior: 'smooth' })
                    }}
                  >{tipo}</button>
                ))}
              </div>
            </div>
          ) : (
            /* Comprar / Arrendar: buscador normal */
            <div className="search-row">
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && doSearch()}
                placeholder={PLACEHOLDERS[tab]}
                aria-label="Buscar inmueble por zona o referencia"
              />
              <button type="button" className="btn-search" onClick={doSearch}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m21 21-4.3-4.3" />
                </svg>
                Buscar ahora
              </button>
            </div>
          )}
        </div>

        <div className="hero-stats">
          <div>
            <b>+{listingsCount}</b>
            <span>Inmuebles disponibles</span>
          </div>
          <div>
            <b>+1.000</b>
            <span>Clientes asesorados</span>
          </div>
          <div>
            <b>+5</b>
            <span>Años de experiencia</span>
          </div>
          <div>
            <b>Santa Marta</b>
            <span>Capital del Caribe</span>
          </div>
        </div>

      </div>
    </section>
  )
}
