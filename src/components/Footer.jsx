import Logo from './Logo.jsx'

export default function Footer({ setPage }) {
  const nav = (page, searchTerm) => {
    if (searchTerm) sessionStorage.setItem('sn_search_q', searchTerm)
    if (setPage) setPage(page)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <footer>
      <div className="container">
        <div>
          <div className="footer-logo-wrap">
            <img src="/logo-power.png" alt="Grupo Sobrenatural" style={{ height: 70, width: 'auto', objectFit: 'contain', filter: 'brightness(0) invert(1)' }} />
          </div>
          <p style={{ marginTop: 14, color: '#b3b3b3', fontSize: 14, maxWidth: 320 }}>
            Expertos en el sector inmobiliario en Santa Marta, con valores y principios de integridad.
          </p>
          <p style={{ marginTop: 14, fontSize: 14 }}>
            <b style={{ color: '#fff' }}>Dirección</b><br />
            Calle 4 #11-03 Local 3, Comuna 3<br />
            Santa Marta, Magdalena, Colombia
          </p>
          <p style={{ marginTop: 10, fontSize: 14 }}>
            <b style={{ color: '#fff' }}>Teléfono / WhatsApp</b><br />
            +57 300 499 4252
          </p>
          <p style={{ marginTop: 10, fontSize: 14 }}>
            <b style={{ color: '#fff' }}>Email</b><br />
            inmobiliariasobrenatural@gmail.com
          </p>
          <p style={{ marginTop: 10, fontSize: 14 }}>
            <a href="https://sobrenaturalinmobiliaria.com" target="_blank" rel="noreferrer" style={{ color: '#fff', textDecoration: 'none' }}>
              🌐 sobrenaturalinmobiliaria.com
            </a>
          </p>
          <div className="social">
            <a href="https://facebook.com/Inmobiliariaensantamarta" aria-label="Facebook" target="_blank" rel="noreferrer">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M22 12a10 10 0 1 0-11.6 9.9v-7h-2.5V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.4h-1.3c-1.3 0-1.7.8-1.7 1.6V12h2.9l-.5 2.9h-2.4v7A10 10 0 0 0 22 12z"/></svg>
            </a>
            <a href="https://instagram.com/inmobiliariaensantamarta" aria-label="Instagram" target="_blank" rel="noreferrer">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="2" width="20" height="20" rx="5"/>
                <path d="M16 11.4A4 4 0 1 1 12.6 8 4 4 0 0 1 16 11.4z"/>
                <line x1="17.5" y1="6.5" x2="17.5" y2="6.5"/>
              </svg>
            </a>
            <a href="https://twitter.com/InmobiliariaSTM" aria-label="X" target="_blank" rel="noreferrer">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M18 2h3l-7 8 8 12h-6l-5-7-6 7H2l8-9L2 2h6l5 7 5-7z"/></svg>
            </a>
            <a href="https://wa.me/573004994252" aria-label="WhatsApp" target="_blank" rel="noreferrer">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M20.5 3.5A11 11 0 0 0 3.4 17l-1.4 5 5.2-1.4a11 11 0 0 0 16.3-9.5c0-2.9-1.2-5.7-3-7.6zm-8.6 16.9a9.1 9.1 0 0 1-4.6-1.3l-.3-.2-3.1.8.8-3-.2-.3a9.1 9.1 0 1 1 7.4 4zm5-6.8c-.3-.1-1.6-.8-1.9-.9s-.4-.1-.6.1-.7.9-.9 1.1-.3.2-.6.1a7.4 7.4 0 0 1-2.2-1.3 8.2 8.2 0 0 1-1.5-1.9c-.2-.3 0-.4.1-.6l.4-.4c.1-.1.2-.3.3-.4s0-.3 0-.5-.6-1.6-.8-2.1-.5-.5-.6-.5H8c-.2 0-.5.1-.8.4a2.9 2.9 0 0 0-.9 2.1 5 5 0 0 0 1 2.7 11.2 11.2 0 0 0 4.3 3.8c.6.3 1.1.5 1.5.6a3.6 3.6 0 0 0 1.6.1 2.7 2.7 0 0 0 1.7-1.2 2.1 2.1 0 0 0 .2-1.2c-.1-.2-.3-.3-.6-.4z"/></svg>
            </a>
          </div>
        </div>

        <div>
          <h5>Comprar</h5>
          <button className="footer-nav-btn" onClick={() => nav('buy', 'Casa')}>Casas en venta</button>
          <button className="footer-nav-btn" onClick={() => nav('buy', 'Apartamento')}>Apartamentos en venta</button>
          <button className="footer-nav-btn" onClick={() => nav('buy', 'Penthouse')}>Penthouse</button>
          <button className="footer-nav-btn" onClick={() => nav('buy', 'Finca')}>Fincas y cabañas</button>
          <button className="footer-nav-btn" onClick={() => nav('buy', 'Lote')}>Lotes y terrenos</button>
          <button className="footer-nav-btn" onClick={() => nav('proyectos')}>Proyectos de obra nueva</button>
          <button className="footer-nav-btn" onClick={() => nav('buy', 'playa')}>Casas de playa</button>
          <button className="footer-nav-btn" onClick={() => nav('buy', 'Local')}>Locales comerciales</button>
        </div>

        <div>
          <h5>Arrendar</h5>
          <button className="footer-nav-btn" onClick={() => nav('rent', 'Apartamento')}>Apartamentos</button>
          <button className="footer-nav-btn" onClick={() => nav('rent', 'Apartaestudio')}>Apartaestudios</button>
          <button className="footer-nav-btn" onClick={() => nav('rent', 'Casa')}>Casas</button>
          <button className="footer-nav-btn" onClick={() => nav('rent', 'Cabaña')}>Cabañas</button>
          <button className="footer-nav-btn" onClick={() => nav('rent', 'amoblado')}>Amoblados</button>
          <button className="footer-nav-btn" onClick={() => nav('rent', 'Local')}>Locales</button>
          <button className="footer-nav-btn" onClick={() => nav('rent', 'Finca')}>Fincas</button>
          <button className="footer-nav-btn" onClick={() => nav('rent', 'temporada')}>Temporadas</button>
        </div>

        <div>
          <h5>Compañía</h5>
          <button className="footer-nav-btn" onClick={() => nav('home')}>Sobre nosotros</button>
          <button className="footer-nav-btn" onClick={() => nav('blog')}>Blog e inversión</button>
          <button className="footer-nav-btn" onClick={() => nav('sell')}>Publica tu propiedad</button>
          <button className="footer-nav-btn" onClick={() => nav('avaluo')}>Avalúos</button>
          <button className="footer-nav-btn" onClick={() => nav('vender')}>Vende con nosotros</button>
          <a href="https://wa.me/573004994252?text=Hola%2C+necesito+información+sobre+contratos" target="_blank" rel="noreferrer" className="footer-nav-btn">Contrato de arrendamiento</a>
          <a href="mailto:inmobiliariasobrenatural@gmail.com" className="footer-nav-btn">Contacto</a>
        </div>
      </div>
      <div className="container legal">
        © 2026 Grupo Sobrenatural® Inmobiliaria — NIT 901831951-3 — Santa Marta, Magdalena, Colombia. Todos los derechos reservados.
      </div>
      <div className="footer-version">v1.04.1</div>
    </footer>
  )
}
