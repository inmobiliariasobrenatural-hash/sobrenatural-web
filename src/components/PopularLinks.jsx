// Cada link define su acción: { page, search?, blogId?, whatsapp? }
// El componente recibe setPage y construye los handlers automáticamente.

const ZONES = [
  'Playa Salguero','Pozos Colorados','Bavaria','El Jardín','Bellavista','Yucal',
  'Minca','Bello Horizonte','Miracampestre','Pueblo Viejo','Centro histórico',
  'El Rodadero','Taganga','Gaira','Mamatoco','Ciudad Jardín','La Concepción',
  'Manzanares','Cundí','Prado','Libertador','Los Alcázares','20 de Julio'
]

const RENTAL_LINKS = [
  { label: 'Apartamentos en Playa Salguero',   page: 'rent', search: 'Playa Salguero' },
  { label: 'Apartamentos en Bellavista',        page: 'rent', search: 'Bellavista' },
  { label: 'Apartamentos en El Rodadero',       page: 'rent', search: 'El Rodadero' },
  { label: 'Apartamentos en Pozos Colorados',   page: 'rent', search: 'Pozos Colorados' },
  { label: 'Apartamentos en Centro histórico',  page: 'rent', search: 'Centro histórico' },
  { label: 'Apartamentos en Bavaria',           page: 'rent', search: 'Bavaria' },
  { label: 'Apartamentos en Bello Horizonte',   page: 'rent', search: 'Bello Horizonte' },
  { label: 'Apartaestudios en Santa Marta',     page: 'rent', search: 'Apartaestudio' },
  { label: 'Amoblados por temporada',           page: 'rent', search: 'amoblado' },
  { label: 'Apartamentos económicos',           page: 'rent', search: 'Apartamento' },
  { label: 'Penthouse en arriendo',             page: 'rent', search: 'Penthouse' },
]

const RESOURCE_LINKS = [
  { label: 'Casas en venta',                   page: 'buy',      search: 'Casa' },
  { label: 'Administración de arriendos',       whatsapp: 'Hola, me interesa el servicio de administración de arriendos de Grupo Sobrenatural.' },
  { label: 'Publica tu propiedad',              page: 'sell' },
  { label: 'Contratos de arrendamiento',        whatsapp: 'Hola, necesito información sobre contratos de arrendamiento.' },
  { label: 'Apartamentos en venta',             page: 'buy',      search: 'Apartamento' },
  { label: 'Proyectos de obra nueva',           page: 'proyectos' },
  { label: '¿Cuánto vale mi casa?',             page: 'avaluo' },
  { label: 'Vende con nosotros',                page: 'vender' },
  { label: 'Lotes y terrenos',                  page: 'buy',      search: 'Lote' },
  { label: 'Tendencias del mercado 2026',       blogId: 103 },
  { label: 'Noticias inmobiliarias',            page: 'blog' },
  { label: 'Fincas y cabañas',                  page: 'buy',      search: 'Finca' },
  { label: 'Casas en arriendo',                 page: 'rent',     search: 'Casa' },
  { label: 'Guía para propietarios',            blogId: 101 },
  { label: 'Inversión inmobiliaria',            page: 'blog' },
  { label: 'Locales comerciales',               page: 'buy',      search: 'Local' },
  { label: 'Consejos para comprar',             page: 'blog' },
  { label: 'Consejos para vender',              page: 'vender' },
  { label: 'Tips para arrendar',                page: 'rent' },
  { label: 'Avalúo de mi propiedad',            page: 'avaluo' },
  { label: 'Casas de playa',                    page: 'buy',      search: 'playa' },
  { label: 'Conoce Grupo Sobrenatural',         blogId: 102 },
  { label: 'Contáctanos por WhatsApp',          whatsapp: 'Hola, me gustaría recibir asesoría inmobiliaria.' },
]

export default function PopularLinks({ setPage }) {

  // Navega a una página con búsqueda opcional
  const go = (link) => {
    if (link.whatsapp) {
      window.open(`https://wa.me/573004994252?text=${encodeURIComponent(link.whatsapp)}`, '_blank', 'noreferrer')
      return
    }
    if (link.blogId) {
      sessionStorage.setItem('sn_blog_article_id', String(link.blogId))
      if (setPage) setPage('blog')
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    if (link.search) {
      sessionStorage.setItem('sn_search_q', link.search)
    }
    if (setPage) setPage(link.page)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const goZone = (zone, page = 'buy') => {
    sessionStorage.setItem('sn_search_q', zone)
    if (setPage) setPage(page)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="links-wrap">
      <div className="container">

        {/* Zonas populares */}
        <div className="links-section">
          <h3>Zonas populares de Santa Marta</h3>
          <div className="links-cols">
            {ZONES.map(zone => (
              <button key={zone} className="pl-link" onClick={() => goZone(zone)}>
                {zone}
              </button>
            ))}
            <button className="pl-link pl-link-more" onClick={() => setPage && setPage('buy')}>
              Ver más →
            </button>
          </div>
        </div>

        {/* Apartamentos en arriendo */}
        <div className="links-section">
          <h3>Apartamentos en arriendo populares</h3>
          <div className="links-cols">
            {RENTAL_LINKS.map(link => (
              <button key={link.label} className="pl-link" onClick={() => go(link)}>
                {link.label}
              </button>
            ))}
            <button className="pl-link pl-link-more" onClick={() => setPage && setPage('rent')}>
              Ver más →
            </button>
          </div>
        </div>

        {/* Recursos populares */}
        <div className="links-section">
          <h3>Recursos populares</h3>
          <div className="links-cols">
            {RESOURCE_LINKS.map(link => (
              <button key={link.label} className="pl-link" onClick={() => go(link)}>
                {link.label}
              </button>
            ))}
          </div>
        </div>

      </div>
    </div>
  )
}
