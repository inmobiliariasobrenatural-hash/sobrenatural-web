export default function VenderConNosotros({ setPage }) {
  const steps = [
    { n: '01', icon: '📞', t: 'Nos contactas', d: 'Llámanos, escríbenos por WhatsApp o completa el formulario en línea. Te respondemos en menos de 2 horas.' },
    { n: '02', icon: '🏠', t: 'Visitamos tu inmueble', d: 'Un asesor experto visita tu propiedad, toma fotografías profesionales y realiza el avalúo sin costo.' },
    { n: '03', icon: '📋', t: 'Firmamos la autorización', d: 'Firmamos el contrato de comercialización (con o sin exclusividad) de forma digital desde tu dispositivo.' },
    { n: '04', icon: '🌐', t: 'Publicamos en +20 portales', d: 'Tu inmueble aparece simultáneamente en Fincaraíz, Metrocuadrado, OLX, Ciencuadras y más.' },
    { n: '05', icon: '💬', d: 'Recibimos y filtramos los contactos de compradores serios y te los enviamos en tiempo real.', t: 'Gestionamos los leads' },
    { n: '06', icon: '🤝', t: 'Cerramos el negocio', d: 'Acompañamiento legal y notarial hasta el cierre exitoso. Tú solo firmas y recibes tu dinero.' },
  ]

  const beneficios = [
    { icon: '💰', t: 'Sin costo inicial', d: 'Publicamos gratis. Solo cobramos comisión al cerrar exitosamente.' },
    { icon: '🌐', t: '+20 portales simultáneos', d: 'Máxima exposición en todos los portales líderes de Colombia.' },
    { icon: '📸', t: 'Fotos y video profesional', d: 'Material visual de alta calidad para atraer más compradores.' },
    { icon: '⚡', t: 'Respuesta rápida', d: 'Atendemos leads en tiempo real para no perder ningún interesado.' },
    { icon: '🔒', t: 'Proceso 100% seguro', d: 'Verificamos cada comprador. Tu propiedad está protegida.' },
    { icon: '📊', t: 'Estadísticas en tiempo real', d: 'Accede a tu panel y ve cuántas personas vieron tu inmueble.' },
  ]

  return (
    <div className="vender-page">
      {/* Hero */}
      <div className="vender-hero">
        <div className="container">
          <div className="vender-hero-content">
            <span className="vender-hero-badge">Para propietarios e inversionistas</span>
            <h1>Vende o arrienda tu inmueble<br/>más rápido, con más visibilidad</h1>
            <p>Publicamos tu propiedad gratis en +20 portales inmobiliarios y gestionamos todo el proceso de principio a fin. Tú solo esperas la oferta.</p>
            <div className="vender-hero-btns">
              <button className="btn btn-primary vender-hero-cta" onClick={() => { sessionStorage.setItem('sn_auth_tab','register'); setPage('sell') }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                Publicar mi inmueble gratis
              </button>
              <a href="https://wa.me/573004994252?text=Hola%2C%20quiero%20vender%20mi%20inmueble%20con%20ustedes"
                 target="_blank" rel="noopener" className="btn btn-outline vender-hero-wa">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M20.5 3.5A11 11 0 0 0 3.4 17l-1.4 5 5.2-1.4a11 11 0 0 0 16.3-9.5c0-2.9-1.2-5.7-3-7.6zm-8.6 16.9a9.1 9.1 0 0 1-4.6-1.3l-.3-.2-3.1.8.8-3-.2-.3a9.1 9.1 0 1 1 7.4 4zm5-6.8c-.3-.1-1.6-.8-1.9-.9s-.4-.1-.6.1-.7.9-.9 1.1-.3.2-.6.1a7.4 7.4 0 0 1-2.2-1.3 8.2 8.2 0 0 1-1.5-1.9c-.2-.3 0-.4.1-.6l.4-.4c.1-.1.2-.3.3-.4s0-.3 0-.5-.6-1.6-.8-2.1-.5-.5-.6-.5H8c-.2 0-.5.1-.8.4a2.9 2.9 0 0 0-.9 2.1 5 5 0 0 0 1 2.7 11.2 11.2 0 0 0 4.3 3.8c.6.3 1.1.5 1.5.6a3.6 3.6 0 0 0 1.6.1 2.7 2.7 0 0 0 1.7-1.2 2.1 2.1 0 0 0 .2-1.2c-.1-.2-.3-.3-.6-.4z"/></svg>
                Hablar con un asesor
              </a>
            </div>
            <div className="vender-hero-stats">
              <div><strong>+6</strong><span>Años de experiencia</span></div>
              <div><strong>+1.000</strong><span>Clientes satisfechos</span></div>
              <div><strong>+20</strong><span>Portales aliados</span></div>
            </div>
          </div>
        </div>
      </div>

      {/* Beneficios */}
      <section className="vender-beneficios">
        <div className="container">
          <div className="vender-section-head">
            <h2>¿Por qué publicar con nosotros?</h2>
            <p>Somos tu aliado estratégico para cerrar el mejor negocio inmobiliario</p>
          </div>
          <div className="vender-beneficios-grid">
            {beneficios.map(b => (
              <div key={b.t} className="vender-beneficio-card">
                <span className="vender-ben-icon">{b.icon}</span>
                <h3>{b.t}</h3>
                <p>{b.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Proceso paso a paso */}
      <section className="vender-proceso">
        <div className="container">
          <div className="vender-section-head">
            <h2>Así funciona el proceso</h2>
            <p>De principio a fin, te acompañamos en cada etapa</p>
          </div>
          <div className="vender-steps">
            {steps.map((s, i) => (
              <div key={s.n} className="vender-step">
                <div className="vender-step-num">{s.n}</div>
                <div className="vender-step-icon">{s.icon}</div>
                <h3>{s.t}</h3>
                <p>{s.d}</p>
                {i < steps.length - 1 && <div className="vender-step-arrow">→</div>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Tipos de comercialización */}
      <section className="vender-exclus">
        <div className="container">
          <div className="vender-section-head">
            <h2>Elige la modalidad que más te conviene</h2>
          </div>
          <div className="vender-exclus-grid">
            <div className="vender-exclus-card">
              <div className="vender-exclus-badge">🔓 Sin Exclusividad</div>
              <h3>Comercialización Libre</h3>
              <p>Tu inmueble puede ser gestionado simultáneamente por Grupo Sobrenatural y otras inmobiliarias. Más actores buscando comprador.</p>
              <ul>
                <li>✅ Publicación en +20 portales</li>
                <li>✅ Sin compromiso de permanencia</li>
                <li>✅ Comisión solo al cerrar</li>
                <li>✅ Puedes seguir promocionando tú mismo</li>
              </ul>
            </div>
            <div className="vender-exclus-card featured">
              <div className="vender-exclus-badge vip">⭐ Con Exclusividad</div>
              <h3>Comercialización Exclusiva</h3>
              <p>Nuestro equipo se enfoca 100% en tu inmueble. Más recursos, mejor posicionamiento y atención prioritaria.</p>
              <ul>
                <li>✅ Mayor inversión en marketing</li>
                <li>✅ Fotografía y video profesional</li>
                <li>✅ Atención prioritaria de compradores</li>
                <li>✅ Posición destacada en portales</li>
                <li>✅ Asesor dedicado exclusivo</li>
              </ul>
              <span className="vender-exclus-recomienda">⭐ Recomendado</span>
            </div>
          </div>
        </div>
      </section>

      {/* CTA final */}
      <section className="vender-cta-final">
        <div className="container">
          <h2>¿Listo para vender o arrendar?</h2>
          <p>Publica hoy y empieza a recibir contactos de compradores reales. Es gratis y sin compromisos.</p>
          <div className="vender-cta-btns">
            <button className="btn btn-primary" onClick={() => { sessionStorage.setItem('sn_auth_tab','register'); setPage('sell') }}>
              Publicar mi inmueble gratis
            </button>
            <a href="https://wa.me/573004994252?text=Quiero%20vender%20con%20Grupo%20Sobrenatural"
               target="_blank" rel="noopener" className="btn btn-outline">
              Contactar a un asesor
            </a>
          </div>
        </div>
      </section>
    </div>
  )
}
