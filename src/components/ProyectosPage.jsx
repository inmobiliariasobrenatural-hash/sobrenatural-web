import { useState, useEffect } from 'react'

// ── Iconos SVG para las características de los proyectos ───────────────────────
const IconBed = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 7v11" /><path d="M3 12h15a3 3 0 0 1 3 3v3" /><path d="M3 16h18" /><path d="M7 12V9.5A1.5 1.5 0 0 1 8.5 8h4A1.5 1.5 0 0 1 14 9.5V12" />
  </svg>
)
const IconArea = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="15 3 21 3 21 9" /><polyline points="9 21 3 21 3 15" /><line x1="21" y1="3" x2="14" y2="10" /><line x1="3" y1="21" x2="10" y2="14" />
  </svg>
)
const IconUnits = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="4" y="2" width="16" height="20" rx="1" /><path d="M9 22v-4h6v4" /><path d="M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01" />
  </svg>
)
const IconDate = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
  </svg>
)

// ── Proyectos de obra nueva en Santa Marta (datos públicos de portales y constructoras) ──
// Estado: 'planos' = En planos · 'construccion' = En construcción · 'casi' = Casi terminado
// Precios "desde" tomados de listados públicos; conviene confirmarlos con cada constructora.
const PROYECTOS = [
  {
    id: 'costa-serrana',
    nombre: 'Costa Serrana',
    desarrollador: 'Campos Saab Constructora',
    tipo: 'Apartamento',
    estado: 'Casi terminado', estadoClass: 'casi',
    zona: 'Pozos Colorados, Santa Marta',
    precio_desde: '$317.000.000', currency: 'COP',
    unidades: 171, entrega: '2026', habitaciones: '1 - 3', area: '35 - 114 m²',
    image: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=900&q=60',
    amenidades: ['Terraza panorámica', 'Lobby hotelero', 'Piscina', 'Gimnasio', 'Spa'],
    descripcion: 'Apartamentos de 1, 2 y 3 alcobas en Pozos Colorados, entre la Sierra Nevada y el mar Caribe. Torre de 21 pisos con 171 unidades y amenidades tipo resort. Entrega prevista para 2026.',
    destacado: true,
  },
  {
    id: 'reserva-del-mar',
    nombre: 'Reserva del Mar — Bello Horizonte',
    desarrollador: 'AR Construcciones',
    tipo: 'Apartamento',
    estado: 'Casi terminado', estadoClass: 'casi',
    zona: 'Bello Horizonte, Santa Marta',
    precio_desde: '$441.999.000', currency: 'COP',
    unidades: 96, entrega: '2026', habitaciones: '1 - 3', area: '37 - 87 m²',
    image: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=900&q=60',
    amenidades: ['Vista al mar', 'Piscina', 'Gimnasio', 'Zona BBQ', 'Seguridad 24/7'],
    descripcion: 'Proyecto de apartamentos de 1, 2 y 3 alcobas en la zona hotelera de Bello Horizonte, a pasos de la playa. Varias etapas, con unidades en fase final de entrega.',
    destacado: false,
  },
  {
    id: 'donama',
    nombre: 'Donama',
    desarrollador: 'Mipko Constructores',
    tipo: 'Apartamento',
    estado: 'En construcción', estadoClass: 'construccion',
    zona: 'Playa Salguero, Santa Marta',
    precio_desde: '$634.358.000', currency: 'COP',
    unidades: 188, entrega: '2026', habitaciones: '2', area: '80 - 97 m²',
    image: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=60',
    amenidades: ['Primera línea de playa', 'Lobby doble altura', 'Coworking', 'Piscina', 'Game room'],
    descripcion: 'Vivienda turística de lujo en primera línea de Playa Salguero. Torre de 23 pisos con 188 apartasuites y vista garantizada al mar. Más de 160 unidades ya vendidas.',
    destacado: true,
  },
  {
    id: 'salinas-del-sol',
    nombre: 'Salinas del Sol',
    desarrollador: 'Jiménez Constructores',
    tipo: 'Apartamento',
    estado: 'En construcción', estadoClass: 'construccion',
    zona: 'Pozos Colorados, Santa Marta',
    precio_desde: '$520.000.000', currency: 'COP',
    unidades: 180, entrega: '2027', habitaciones: '1 - 3', area: '37 - 90 m²',
    image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=900&q=60',
    amenidades: ['A 200 m del mar', 'Vistas panorámicas', 'Piscina', 'Gimnasio', 'Seguridad'],
    descripcion: 'Tres torres de 21 pisos a 200 metros del mar en Pozos Colorados. Su configuración rotada 45° garantiza vistas panorámicas al mar y la bahía desde cada apartamento.',
    destacado: false,
  },
  {
    id: 'salea',
    nombre: 'Salea Bello Horizonte',
    desarrollador: 'Mipko Constructores',
    tipo: 'Apartamento',
    estado: 'En construcción', estadoClass: 'construccion',
    zona: 'Bello Horizonte, Santa Marta',
    precio_desde: '$386.000.000', currency: 'COP',
    unidades: 110, entrega: '2027', habitaciones: '1 - 2', area: '32 - 88 m²',
    image: 'https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=900&q=60',
    amenidades: ['A 300 m del mar', 'Vista al mar', 'Renta vacacional', 'Piscina', 'Cerca CC Zazué'],
    descripcion: 'Apartamentos y aparta suites en Bello Horizonte, a 300 metros del mar y junto al CC Zazué. Distribuciones modernas pensadas para inversión turística o segunda vivienda.',
    destacado: false,
  },
  {
    id: 'rodadero-living',
    nombre: 'Rodadero Living',
    desarrollador: 'Rodadero Living',
    tipo: 'Apartaestudio',
    estado: 'En construcción', estadoClass: 'construccion',
    zona: 'Rodadero Norte, Santa Marta',
    precio_desde: '$326.000.000', currency: 'COP',
    unidades: 481, entrega: '2027', habitaciones: '1 - 2', area: '31 - 83 m²',
    image: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=900&q=60',
    amenidades: ['A 150 m del mar', 'Piscinas', 'Jacuzzi', 'Spa', 'Rooftop'],
    descripcion: 'Torre de 23 pisos con 481 apartasuites a 150 metros del mar en Rodadero Norte. Pensado para inversión con renta vacacional; rooftop con atardeceres del Caribe.',
    destacado: true,
  },
  {
    id: 'marena',
    nombre: 'Marena',
    desarrollador: 'Constructora Jiménez',
    tipo: 'Apartamento',
    estado: 'En planos', estadoClass: 'planos',
    zona: 'Pozos Colorados, Santa Marta',
    precio_desde: '$490.000.000', currency: 'COP',
    unidades: 200, entrega: '2028', habitaciones: '1 - 2', area: '25 - 77 m²',
    image: 'https://images.unsplash.com/photo-1502005229762-cf1b2da7c5d6?auto=format&fit=crop&w=900&q=60',
    amenidades: ['+50 amenidades', 'Vista al mar', 'Piscinas', 'Inversión turística', 'Zona valorización'],
    descripcion: 'Ambicioso proyecto turístico con más de 50 amenidades en el corredor de mayor valorización entre Pozos Colorados y Bello Horizonte. Apartamentos con vista al mar.',
    destacado: false,
  },
  {
    id: 'natura-sua',
    nombre: 'Natura Súa',
    desarrollador: 'Constructora con +50 años',
    tipo: 'Apartamento',
    estado: 'En planos', estadoClass: 'planos',
    zona: 'Pozos Colorados, Santa Marta',
    precio_desde: '$1.633.000.000', currency: 'COP',
    unidades: 80, entrega: '2028', habitaciones: '2 - 3', area: '90 - 200 m²',
    image: 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=900&q=60',
    amenidades: ['Frente al mar', 'Acabados de lujo', 'Amenidades premium', 'Constructora +50 años'],
    descripcion: 'Apartamentos de alta gama a pocos pasos del mar en Pozos Colorados, respaldados por una constructora con más de 50 años y más de 4.000 unidades entregadas en Colombia.',
    destacado: false,
  },
  {
    id: 'arewa',
    nombre: 'Arewa',
    desarrollador: 'Constructora Arewa',
    tipo: 'Apartamento',
    estado: 'En planos', estadoClass: 'planos',
    zona: 'Rodadero Sur, Santa Marta',
    precio_desde: null, currency: 'COP',
    unidades: 224, entrega: '2028', habitaciones: '1 - 2', area: '37 - 75 m²',
    image: 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=900&q=60',
    amenidades: ['Rentabilidad vacacional', 'Vista al mar', 'Piscina', 'Jacuzzi', 'Sauna'],
    descripcion: 'Torre de 23 pisos más altillo con 224 apartamentos de 37 a 75 m² en Rodadero Sur, junto a Farmatodo y CC Arrecifes. Pensado para inversión con renta vacacional. Entrega prevista hacia 2028.',
    destacado: false,
  },
]

const ESTADOS = ['Todos', 'Casi terminado', 'En construcción', 'En planos']
const TIPOS   = ['Todos', 'Apartamento', 'Apartaestudio']

const ESTADO_COLORS = {
  planos:       { bg: '#eff6ff', color: '#1d4ed8', label: 'En planos' },
  construccion: { bg: '#fff7ed', color: '#c2410c', label: 'En construcción' },
  casi:         { bg: '#f0fdf4', color: '#166534', label: 'Casi terminado' },
}

export default function ProyectosPage({ setPage }) {
  const [estadoFiltro, setEstadoFiltro] = useState('Todos')
  const [tipoFiltro,   setTipoFiltro]   = useState('Todos')
  const [search,       setSearch]       = useState('')
  const [selected,     setSelected]     = useState(null)

  // Leer búsqueda que viene del Hero (sessionStorage)
  useEffect(() => {
    const q = sessionStorage.getItem('sn_search_q') || ''
    if (q) {
      sessionStorage.removeItem('sn_search_q')
      const tipoMatch = TIPOS.find(t => t !== 'Todos' && t.toLowerCase() === q.toLowerCase())
      if (tipoMatch) setTipoFiltro(tipoMatch)
      else setSearch(q)
    }
  }, [])

  const filtered = PROYECTOS.filter(p => {
    if (estadoFiltro !== 'Todos' && p.estado !== estadoFiltro) return false
    if (tipoFiltro   !== 'Todos' && p.tipo  !== tipoFiltro)   return false
    if (search.trim()) {
      const q = search.trim().toLowerCase()
      const hay = [p.nombre, p.zona, p.tipo, p.desarrollador, p.estado].join(' ').toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })

  if (selected) return <ProyectoDetail proyecto={selected} onBack={() => setSelected(null)} />

  return (
    <div className="proyectos-page">

      {/* Hero */}
      <div className="proyectos-hero">
        <div className="container">
          <div className="proyectos-hero-badge">Proyectos de Obra Nueva</div>
          <h1>Invierte desde planos en Santa Marta</h1>
          <p>Descubre los proyectos residenciales de obra nueva del Caribe colombiano.<br />
          Precios de lanzamiento, cuotas flexibles y acompañamiento total.</p>
          <div className="proyectos-hero-stats">
            <div><b>{PROYECTOS.length}</b><span>Proyectos activos</span></div>
            <div><b>{PROYECTOS.reduce((a, p) => a + p.unidades, 0)}</b><span>Unidades disponibles</span></div>
            <div><b>0%</b><span>Comisión para compradores</span></div>
          </div>
        </div>
      </div>

      {/* Filtros */}
      <div className="proyectos-filters-bar">
        <div className="container">
          <div className="proyectos-search-wrap">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input
              className="proyectos-search-input"
              placeholder="Buscar por nombre, zona o constructora..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {search && (
              <button className="proyectos-search-clear" onClick={() => setSearch('')} aria-label="Limpiar">✕</button>
            )}
          </div>

          <div className="proyectos-filters-row">
            <div className="proyectos-filter-group">
              <span className="proyectos-filter-label">Estado</span>
              {ESTADOS.map(e => (
                <button
                  key={e}
                  className={'proyectos-pill' + (estadoFiltro === e ? ' active' : '')}
                  onClick={() => setEstadoFiltro(e)}
                >{e}</button>
              ))}
            </div>
            <div className="proyectos-filter-divider" />
            <div className="proyectos-filter-group">
              <span className="proyectos-filter-label">Tipo</span>
              {TIPOS.map(t => (
                <button
                  key={t}
                  className={'proyectos-pill' + (tipoFiltro === t ? ' active' : '')}
                  onClick={() => setTipoFiltro(t)}
                >{t}</button>
              ))}
            </div>
          </div>
          <p className="proyectos-count">
            <b>{filtered.length}</b> proyecto{filtered.length !== 1 ? 's' : ''} encontrado{filtered.length !== 1 ? 's' : ''}
          </p>
        </div>
      </div>

      {/* Grid de proyectos */}
      <div className="container">
        {filtered.length === 0 ? (
          <div className="proyectos-empty">
            <span>🔍</span>
            <p>No hay proyectos con esos filtros.</p>
            <button className="btn btn-outline" onClick={() => { setEstadoFiltro('Todos'); setTipoFiltro('Todos'); setSearch('') }}>
              Ver todos
            </button>
          </div>
        ) : (
          <div className="proyectos-grid">
            {filtered.map(p => {
              const est = ESTADO_COLORS[p.estadoClass] || ESTADO_COLORS.construccion
              return (
                <div key={p.id} className={'proyectos-card' + (p.destacado ? ' destacado' : '')} onClick={() => setSelected(p)}>
                  {p.destacado && <div className="proyectos-card-featured-tag">★ Destacado</div>}
                  <div className="proyectos-card-img" style={{ backgroundImage: `url('${p.image}')` }}>
                    <span className="proyectos-card-estado" style={{ background: est.bg, color: est.color }}>
                      {est.label}
                    </span>
                  </div>
                  <div className="proyectos-card-body">
                    <div className="proyectos-card-tipo">{p.tipo} · {p.zona}</div>
                    <h3 className="proyectos-card-nombre">{p.nombre}</h3>
                    <div className="proyectos-card-dev">{p.desarrollador}</div>
                    <div className="proyectos-card-precio">
                      {p.precio_desde
                        ? <>Desde <strong>{p.precio_desde}</strong></>
                        : <strong>Precios de lanzamiento</strong>}
                    </div>
                    <div className="proyectos-card-specs">
                      <span><IconBed /> {p.habitaciones} hab.</span>
                      <span><IconArea /> {p.area}</span>
                      <span><IconUnits /> {p.unidades} unidades</span>
                      <span><IconDate /> {p.entrega}</span>
                    </div>
                    <div className="proyectos-card-amenidades">
                      {p.amenidades.slice(0, 3).map(a => (
                        <span key={a} className="proyectos-amenidad-tag">{a}</span>
                      ))}
                      {p.amenidades.length > 3 && (
                        <span className="proyectos-amenidad-tag more">+{p.amenidades.length - 3}</span>
                      )}
                    </div>
                  </div>
                  <div className="proyectos-card-footer">
                    <button className="btn btn-primary proyectos-card-cta">
                      Ver proyecto
                    </button>
                    <a
                      href={`https://wa.me/573004994252?text=${encodeURIComponent(`Hola, me interesa el proyecto "${p.nombre}" en ${p.zona}. ¿Pueden darme más información?`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-outline proyectos-card-wa"
                      onClick={e => e.stopPropagation()}
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M20.5 3.5A11 11 0 0 0 3.4 17l-1.4 5 5.2-1.4a11 11 0 0 0 16.3-9.5c0-2.9-1.2-5.7-3-7.6z"/></svg>
                      WhatsApp
                    </a>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* CTA publicar proyecto */}
        <div className="proyectos-cta-banner">
          <div>
            <h3>¿Tienes un proyecto de construcción?</h3>
            <p>Publica tu proyecto en nuestra plataforma y llega a miles de compradores en Santa Marta.</p>
          </div>
          <a
            href="https://wa.me/573004994252?text=Hola%2C+quiero+publicar+mi+proyecto+de+construcción+con+Grupo+Sobrenatural"
            target="_blank"
            rel="noreferrer"
            className="btn btn-primary"
          >
            Publicar mi proyecto
          </a>
        </div>
      </div>
    </div>
  )
}

// ── Vista detalle de proyecto ─────────────────────────────────────────────────
function ProyectoDetail({ proyecto: p, onBack }) {
  const est = ESTADO_COLORS[p.estadoClass] || ESTADO_COLORS.construccion
  return (
    <div className="proyectos-detail">
      <div className="container">
        <button className="proyectos-back-btn" onClick={onBack}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="15 18 9 12 15 6"/></svg>
          Volver a proyectos
        </button>

        <div className="proyectos-detail-grid">
          <div className="proyectos-detail-img" style={{ backgroundImage: `url('${p.image}')` }}>
            <span className="proyectos-card-estado" style={{ background: est.bg, color: est.color, position:'absolute', top:16, left:16, bottom:'auto' }}>
              {est.label}
            </span>
          </div>

          <div className="proyectos-detail-info">
            <div className="proyectos-card-tipo">{p.tipo} · {p.zona}</div>
            <h1 className="proyectos-detail-nombre">{p.nombre}</h1>
            <p className="proyectos-detail-dev">Por {p.desarrollador}</p>
            <div className="proyectos-detail-precio">
              {p.precio_desde
                ? <>Desde <strong>{p.precio_desde}</strong></>
                : <strong>Precios de lanzamiento — consulta disponibilidad</strong>}
            </div>

            <div className="proyectos-detail-specs-grid">
              <div><span><IconBed /></span><b>{p.habitaciones}</b><small>habitaciones</small></div>
              <div><span><IconArea /></span><b>{p.area}</b><small>área</small></div>
              <div><span><IconUnits /></span><b>{p.unidades}</b><small>unidades</small></div>
              <div><span><IconDate /></span><b>{p.entrega}</b><small>entrega</small></div>
            </div>

            <p className="proyectos-detail-desc">{p.descripcion}</p>

            <div className="proyectos-detail-amenidades">
              <h4>Amenidades</h4>
              <div className="proyectos-amenidades-list">
                {p.amenidades.map(a => (
                  <span key={a} className="proyectos-amenidad-tag">✓ {a}</span>
                ))}
              </div>
            </div>

            <div className="proyectos-detail-actions">
              <a
                href={`https://wa.me/573004994252?text=${encodeURIComponent(`Hola, me interesa el proyecto "${p.nombre}". ¿Pueden darme más información y enviarme el brochure?`)}`}
                target="_blank"
                rel="noreferrer"
                className="btn btn-primary"
              >
                Solicitar información
              </a>
              <a
                href={`https://wa.me/573004994252?text=${encodeURIComponent(`Hola, quiero agendar una visita al proyecto "${p.nombre}" en ${p.zona}.`)}`}
                target="_blank"
                rel="noreferrer"
                className="btn btn-outline"
              >
                Agendar visita
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
