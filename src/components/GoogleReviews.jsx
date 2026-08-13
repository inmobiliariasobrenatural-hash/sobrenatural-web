const REVIEWS = [
  {
    name: 'Carlos Rodríguez',
    avatar: 'CR',
    rating: 5,
    date: 'hace 2 meses',
    text: 'Excelente atención y profesionalismo. Me ayudaron a encontrar el apartamento perfecto en Pozos Colorados. El proceso fue rápido y transparente. 100% recomendados.',
    color: '#1565c0',
  },
  {
    name: 'María Fernández',
    avatar: 'MF',
    rating: 5,
    date: 'hace 3 meses',
    text: 'Vendimos nuestra casa gracias a Sobrenatural. En menos de 2 meses conseguimos comprador. El equipo estuvo pendiente de todo el proceso. Muy satisfecha con el resultado.',
    color: '#2e7d32',
  },
  {
    name: 'Andrés Gómez',
    avatar: 'AG',
    rating: 5,
    date: 'hace 1 mes',
    text: 'Arrendé un apartamento en el Rodadero a través de ellos. Todo muy bien coordinado, los papeles claros y sin sorpresas. Recomendados totalmente.',
    color: '#e53935',
  },
  {
    name: 'Paola Vargas',
    avatar: 'PV',
    rating: 5,
    date: 'hace 4 meses',
    text: 'Compramos nuestra primera casa con su asesoría. Nos explicaron cada detalle del proceso legal y financiero. Una empresa de confianza con conocimiento real del mercado samario.',
    color: '#7b1fa2',
  },
  {
    name: 'Juan Pereira',
    avatar: 'JP',
    rating: 5,
    date: 'hace 5 meses',
    text: 'Buena atención y respuesta rápida. Publicaron el inmueble en varios portales y recibimos varias ofertas. El proceso tomó un poco más de lo esperado pero finalmente cerramos bien.',
    color: '#f57c00',
  },
  {
    name: 'Sofía Martínez',
    avatar: 'SM',
    rating: 5,
    date: 'hace 1 semana',
    text: 'Increíble experiencia. Desde el primer contacto hasta el cierre del negocio, todo fue impecable. El equipo conoce muy bien el mercado de Santa Marta.',
    color: '#00838f',
  },
]

function Stars({ n }) {
  return (
    <div className="review-stars">
      {[1,2,3,4,5].map(i => (
        <svg key={i} width="16" height="16" viewBox="0 0 24 24"
          fill={i <= n ? '#fbbc04' : '#e0e0e0'} stroke="none">
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
        </svg>
      ))}
    </div>
  )
}

export default function GoogleReviews() {
  const avg = (REVIEWS.reduce((a, r) => a + r.rating, 0) / REVIEWS.length).toFixed(1)
  const totalReviews = 108   // Total real en Google — se muestran 6 reseñas destacadas
  return (
    <section className="reviews-section" id="reviews">
      <div className="container">
        <div className="reviews-header">
          <div className="reviews-header-left">
            <div className="reviews-google-badge">
              <svg width="20" height="20" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              <span>Google Reviews</span>
            </div>
            <div className="reviews-avg">
              <span className="reviews-avg-num">{avg}</span>
              <div>
                <Stars n={5} />
                <span className="reviews-avg-count">{totalReviews}+ reseñas en Google</span>
              </div>
            </div>
          </div>
          <div className="reviews-header-right">
            <h2>Lo que dicen nuestros clientes</h2>
            <p>Calificación real en Google: 5.0 estrellas con más de 108 reseñas</p>
          </div>
        </div>
        <div className="reviews-grid">
          {REVIEWS.map((r, i) => (
            <div key={i} className="review-card">
              <div className="review-top">
                <div className="review-avatar" style={{ background: r.color }}>
                  {r.avatar}
                </div>
                <div className="review-meta">
                  <strong>{r.name}</strong>
                  <span>{r.date}</span>
                </div>
                <svg width="20" height="20" viewBox="0 0 24 24" style={{ marginLeft: 'auto', flexShrink: 0 }}>
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
              </div>
              <Stars n={r.rating} />
              <p className="review-text">"{r.text}"</p>
            </div>
          ))}
        </div>
        <div className="reviews-footer">
          <a
            href="https://www.google.com/search?q=Grupo+Sobrenatural+Inmobiliaria+Santa+Marta"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-outline"
          >
            Ver todas las reseñas en Google
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{marginLeft:'6px'}}>
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
              <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
            </svg>
          </a>
        </div>
      </div>
    </section>
  )
}
