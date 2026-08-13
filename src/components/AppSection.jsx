export default function AppSection() {
  return (
    <section id="app" className="app-section">
      <div className="container">
        <div className="app-coming-soon">
          <div className="app-cs-badge">📱 Muy pronto</div>
          <h2>La App de Grupo Sobrenatural</h2>
          <p className="app-cs-desc">
            Estamos desarrollando nuestra app móvil para que puedas buscar inmuebles,
            agendar visitas, ver estadísticas y gestionar tus publicaciones desde cualquier lugar.
          </p>
          <div className="app-cs-features">
            <span>🔔 Alertas en tiempo real</span>
            <span>❤️ Lista de favoritos</span>
            <span>📅 Agenda de visitas</span>
            <span>📊 Estadísticas</span>
          </div>
          <div className="app-cs-stores">
            <div className="app-cs-store">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" style={{opacity:0.5}}>
                <path d="M17.6 12.5a5.5 5.5 0 0 1 2.6-4.6 5.7 5.7 0 0 0-4.5-2.4c-1.9-.2-3.7 1.1-4.7 1.1-1 0-2.4-1.1-4-1-2 0-3.9 1.2-4.9 3-2.1 3.6-.6 9 1.5 12 .9 1.4 2 3 3.6 3 1.5 0 2-.9 3.8-.9s2.2.9 3.8.9c1.6 0 2.6-1.5 3.6-2.9.6-.9 1-1.8 1.3-2.8-3.1-1.2-3.1-5.4-.1-7.4z"/>
              </svg>
              <div><small>Próximamente en</small><strong>App Store</strong></div>
            </div>
            <div className="app-cs-store">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" style={{opacity:0.5}}>
                <path d="M3.5 2.7c-.3.3-.5.8-.5 1.4v15.8c0 .6.2 1.1.5 1.4l8.6-8.8zM13.3 13.8l3.5 3.6-11.4 6.5c-.4.2-.8.2-1.2 0zm4.9 2.8l-3.6-3.6 3.6-3.7 2.8 1.6c1.4.8 1.4 2.2 0 3zM13.3 11.8 4.6.7c.4-.2.8-.2 1.2 0l11.4 6.5z"/>
              </svg>
              <div><small>Próximamente en</small><strong>Google Play</strong></div>
            </div>
          </div>
          <p className="app-cs-notify">
            ¿Quieres ser de los primeros en descargarla?&nbsp;
            <a href="https://wa.me/573004994252?text=Quiero%20recibir%20notificaci%C3%B3n%20cuando%20la%20app%20est%C3%A9%20disponible"
               target="_blank" rel="noopener" className="app-cs-link">
              Avísame cuando esté lista →
            </a>
          </p>
        </div>
      </div>
    </section>
  )
}
