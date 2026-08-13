import { useState } from 'react'

export default function Nosotros({ setPage }) {
  const [tab, setTab] = useState('equipo')

  return (
    <section id="nosotros" className="nosotros-section">
      <div className="container">
        {/* Tabs */}
        <div className="nosotros-tabs">
          <button
            className={'nosotros-tab-btn' + (tab === 'equipo' ? ' active' : '')}
            onClick={() => setTab('equipo')}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
            </svg>
            Nuestro Equipo
          </button>
          <button
            className={'nosotros-tab-btn' + (tab === 'quienes' ? ' active' : '')}
            onClick={() => setTab('quienes')}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            Quiénes Somos
          </button>
        </div>

        {/* ── TAB: NUESTRO EQUIPO ── */}
        {tab === 'equipo' && (
          <div className="equipo-wrap">
            <div className="equipo-header">
              <h2>Nuestro Equipo</h2>
              <p>El talento detrás de cada negocio exitoso en Santa Marta</p>
            </div>
            <div className="equipo-card-featured">
              <div className="equipo-avatar">
                <img src="/imagenes/LOGO GRUPO SOBRENATURAL.png" alt="Grupo Sobrenatural Inmobiliaria" />
              </div>
              <div className="equipo-info">
                <div className="equipo-nombre">GRUPO SOBRENATURAL INMOBILIARIA</div>
                <div className="equipo-cargo">Inmobiliaria Líder en Santa Marta</div>
                <div className="equipo-exp">
                  <span className="equipo-exp-badge">+6 años de experiencia</span>
                </div>
                <p className="equipo-bio">
                  Somos un equipo de profesionales especializados en el mercado inmobiliario del Caribe colombiano.
                  Con más de 6 años de trayectoria, hemos asesorado a más de 1.000 familias e inversionistas
                  en la compra, venta y arriendo de propiedades en Santa Marta y la región.
                </p>
                <div className="equipo-stats-row">
                  <div className="equipo-stat">
                    <span className="equipo-stat-num">+6</span>
                    <span className="equipo-stat-lbl">Años</span>
                  </div>
                  <div className="equipo-stat">
                    <span className="equipo-stat-num">+1.000</span>
                    <span className="equipo-stat-lbl">Clientes</span>
                  </div>
                  <div className="equipo-stat">
                    <span className="equipo-stat-num">+20</span>
                    <span className="equipo-stat-lbl">Portales</span>
                  </div>
                  <div className="equipo-stat">
                    <span className="equipo-stat-num">100%</span>
                    <span className="equipo-stat-lbl">Confianza</span>
                  </div>
                </div>
                <div className="equipo-contact">
                  <a href="tel:+573004994252" className="equipo-contact-btn">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12 19.79 19.79 0 0 1 1.57 3.47 2 2 0 0 1 3.54 1h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.5a16 16 0 0 0 6 6l.86-.86a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>
                    </svg>
                    +57 300 499 4252
                  </a>
                  <a href="mailto:inmobiliariasobrenatural@gmail.com" className="equipo-contact-btn outline">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                      <polyline points="22,6 12,13 2,6"/>
                    </svg>
                    Enviar correo
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB: QUIÉNES SOMOS ── */}
        {tab === 'quienes' && (
          <div className="quienes-wrap">
            {/* Hero interno */}
            <div className="quienes-hero">
              <div className="quienes-hero-content">
                <div className="quienes-badge">Empresa legalmente constituida · NIT 901831951-3</div>
                <h2 className="quienes-title">Transformamos sueños<br/>en propiedades reales</h2>
                <p className="quienes-subtitle">
                  Somos la inmobiliaria de confianza en Santa Marta desde 2019, especializados
                  en conectar personas con su hogar ideal o su mejor inversión.
                </p>
              </div>
              <div className="quienes-hero-stats">
                {[
                  { num: '+6', lbl: 'Años de experiencia', icon: '🏆' },
                  { num: '+1.000', lbl: 'Clientes asesorados', icon: '👥' },
                  { num: '+20', lbl: 'Portales aliados', icon: '🌐' },
                  { num: '100%', lbl: 'Comprometidos', icon: '💯' },
                ].map(s => (
                  <div key={s.lbl} className="quienes-hero-stat">
                    <span className="quienes-hero-stat-icon">{s.icon}</span>
                    <span className="quienes-hero-stat-num">{s.num}</span>
                    <span className="quienes-hero-stat-lbl">{s.lbl}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Historia & Misión */}
            <div className="quienes-sections">
              <div className="quienes-block">
                <div className="quienes-block-icon">
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#D92228" strokeWidth="1.5">
                    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
                    <polyline points="9 22 9 12 15 12 15 22"/>
                  </svg>
                </div>
                <h3>Nuestra Historia</h3>
                <p>
                  Nacimos en 2019 en la hermosa ciudad de Santa Marta, Magdalena, con una visión clara:
                  democratizar el acceso al mercado inmobiliario del Caribe colombiano. Desde nuestros
                  primeros días, nos dedicamos a brindar un servicio personalizado, honesto y eficiente,
                  poniendo siempre al cliente en el centro de todo lo que hacemos.
                </p>
                <p>
                  Hoy somos referentes en la región con más de 6 años de experiencia, una red de más de
                  20 portales aliados y un equipo comprometido con los resultados de cada cliente.
                </p>
              </div>

              <div className="quienes-block">
                <div className="quienes-block-icon">
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#D92228" strokeWidth="1.5">
                    <circle cx="12" cy="12" r="10"/>
                    <polyline points="12 6 12 12 16 14"/>
                  </svg>
                </div>
                <h3>Misión</h3>
                <p>
                  Conectar a personas con la propiedad de sus sueños en el Caribe colombiano, brindando
                  asesoría profesional, transparente y personalizada en cada etapa del proceso inmobiliario.
                  Somos el puente de confianza entre vendedores, compradores e inversionistas.
                </p>
              </div>

              <div className="quienes-block">
                <div className="quienes-block-icon">
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#D92228" strokeWidth="1.5">
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                  </svg>
                </div>
                <h3>Visión</h3>
                <p>
                  Ser la inmobiliaria más reconocida y confiable de Santa Marta y el Caribe colombiano
                  para 2030, expandiendo nuestra presencia a las principales ciudades de Colombia y
                  posicionando a la región como destino de inversión inmobiliaria de clase mundial.
                </p>
              </div>
            </div>

            {/* Valores */}
            <div className="quienes-valores">
              <h3 className="quienes-valores-title">Nuestros Valores</h3>
              <div className="quienes-valores-grid">
                {[
                  { icon: '🤝', t: 'Honestidad', d: 'Actuamos con total transparencia en cada transacción.' },
                  { icon: '⭐', t: 'Excelencia', d: 'Buscamos superar las expectativas de cada cliente.' },
                  { icon: '💪', t: 'Compromiso', d: 'Nos dedicamos 100% a encontrar la mejor solución.' },
                  { icon: '🌟', t: 'Profesionalismo', d: 'Equipo capacitado con conocimiento profundo del mercado.' },
                  { icon: '🔒', t: 'Seguridad', d: 'Procesos legales y verificados para su tranquilidad.' },
                  { icon: '❤️', t: 'Cercanía', d: 'Un trato humano, cálido y personalizado siempre.' },
                ].map(v => (
                  <div key={v.t} className="quienes-valor-card">
                    <span className="quienes-valor-icon">{v.icon}</span>
                    <h4>{v.t}</h4>
                    <p>{v.d}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Servicios */}
            <div className="quienes-servicios">
              <h3>¿Qué hacemos por ti?</h3>
              <div className="quienes-servicios-grid">
                {[
                  { icon: '🏠', t: 'Compraventa', d: 'Asesoría completa para comprar o vender tu propiedad al mejor precio.' },
                  { icon: '🔑', t: 'Arriendos', d: 'Gestión integral de arriendos: búsqueda, contratos y seguimiento.' },
                  { icon: '📋', t: 'Asesoría Legal', d: 'Acompañamiento jurídico en escrituras, contratos y trámites.' },
                  { icon: '📊', t: 'Avalúos', d: 'Valoración profesional de tu inmueble con metodología certificada.' },
                  { icon: '🌐', t: 'Marketing Digital', d: 'Publicamos en +20 portales para máxima visibilidad de tu propiedad.' },
                  { icon: '🤝', t: 'Gestión de Patrimonio', d: 'Administración y rentabilización de tu portafolio inmobiliario.' },
                ].map(s => (
                  <div key={s.t} className="quienes-servicio-card">
                    <span className="quienes-servicio-icon">{s.icon}</span>
                    <h4>{s.t}</h4>
                    <p>{s.d}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Por qué elegirnos */}
            <div className="quienes-diferenciadores">
              <h3>¿Por qué elegir a Grupo Sobrenatural?</h3>
              <div className="quienes-dif-list">
                {[
                  'Publicamos tu inmueble en +20 portales de forma simultánea y gratuita',
                  'Más de 6 años de experiencia en el mercado de Santa Marta y el Caribe',
                  'Equipo especializado con conocimiento profundo de cada barrio y zona',
                  'Proceso 100% transparente: sin letra pequeña, sin costos ocultos',
                  'Acompañamiento desde la captación hasta el cierre del negocio',
                  'Empresa legalmente constituida ante Cámara de Comercio de Santa Marta',
                ].map((d, i) => (
                  <div key={i} className="quienes-dif-item">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#D92228" strokeWidth="2.5">
                      <polyline points="20 6 9 17 4 12"/>
                    </svg>
                    <span>{d}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Cobertura */}
            <div className="quienes-cobertura">
              <div className="quienes-cob-text">
                <h3>Cobertura</h3>
                <p>
                  Operamos principalmente en <strong>Santa Marta, Magdalena</strong>, con presencia en
                  las principales zonas: Rodadero, Bello Horizonte, El Prado, Mamatoco, Taganga,
                  Ciudad Jardín, Gaira, Pozos Colorados y más.
                </p>
                <p>También gestionamos propiedades en otras ciudades de Colombia para clientes
                  inversionistas que buscan diversificar su portafolio.</p>
              </div>
              <div className="quienes-cob-chips">
                {['Santa Marta', 'Rodadero', 'Bello Horizonte', 'El Prado', 'Taganga', 'Ciudad Jardín', 'Gaira', 'Pozos Colorados', 'Mamatoco', 'Colombia'].map(z => (
                  <span key={z} className="quienes-cob-chip">📍 {z}</span>
                ))}
              </div>
            </div>

            {/* Contacto y CTA */}
            <div className="quienes-cta">
              <div className="quienes-cta-content">
                <h3>¿Listo para encontrar tu propiedad ideal?</h3>
                <p>Nuestro equipo está disponible para asesorarte de manera personalizada</p>
                <div className="quienes-cta-contacto">
                  <div className="quienes-cta-dato">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12 19.79 19.79 0 0 1 1.57 3.47 2 2 0 0 1 3.54 1h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.5a16 16 0 0 0 6 6l.86-.86a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>
                    </svg>
                    +57 300 499 4252
                  </div>
                  <div className="quienes-cta-dato">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                      <polyline points="22,6 12,13 2,6"/>
                    </svg>
                    inmobiliariasobrenatural@gmail.com
                  </div>
                  <div className="quienes-cta-dato">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
                      <circle cx="12" cy="10" r="3"/>
                    </svg>
                    Santa Marta, Magdalena, Colombia
                  </div>
                </div>
                <div className="quienes-cta-btns">
                  <button className="btn btn-primary" onClick={() => setPage && setPage('sell')}>
                    🏠 Publicar mi inmueble
                  </button>
                  <a
                    href="https://wa.me/573004994252?text=Hola%2C%20me%20gustar%C3%ADa%20recibir%20asesor%C3%ADa%20inmobiliaria"
                    target="_blank"
                    rel="noopener"
                    className="btn btn-outline"
                  >
                    💬 Contáctanos
                  </a>
                </div>
              </div>
            </div>

          </div>
        )}
      </div>
    </section>
  )
}
