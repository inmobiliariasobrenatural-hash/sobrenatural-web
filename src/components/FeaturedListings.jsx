import { useMemo, useState, useEffect, useRef, useCallback } from 'react'
import { normalizeCode } from '../utils/normalizeCode.js'
import { propertyUrl } from '../utils/slugify.js'
import { specIcon } from '../utils/specIcons.jsx'
import { subscribeFavorites, toggleFavorite } from '../services/favoritesService.js'

export default function FeaturedListings({ userListings = [], setPage, user = null, onNeedLogin }) {
  // Only show destacado or destacado_vip properties
  const featured = useMemo(() => {
    return (userListings || [])
      .filter(l => l.estado === 'aprobado' && (l.destacado || l.destacado_vip))
      .map(l => ({ ...l, title: l.title || l.titulo, _src: l._source || 'db' }))
      .sort((a, b) => (b.destacado_vip ? 1 : 0) - (a.destacado_vip ? 1 : 0))
  }, [userListings])

  // ── Carousel ────────────────────────────────────────────────────────────────
  const scrollRef = useRef(null)

  useEffect(() => {
    const el = scrollRef.current
    if (!el || featured.length < 2) return
    const id = setInterval(() => {
      const maxScroll = el.scrollWidth - el.clientWidth
      if (el.scrollLeft >= maxScroll - 4) {
        el.scrollTo({ left: 0, behavior: 'smooth' })
      } else {
        el.scrollBy({ left: el.clientWidth * 0.8, behavior: 'smooth' })
      }
    }, 4000)
    return () => clearInterval(id)
  }, [featured.length])

  // ── Favoritos ───────────────────────────────────────────────────────────────
  const [favorites, setFavorites] = useState([])
  const [favToast,  setFavToast]  = useState('')

  useEffect(() => {
    if (!user?.id) { setFavorites([]); return }
    return subscribeFavorites(user.id, setFavorites)
  }, [user?.id])

  const handleFav = useCallback(async (property, e) => {
    e.preventDefault()
    e.stopPropagation()
    if (!user?.id) {
      setFavToast('⚠️ Inicia sesión para guardar favoritos')
      setTimeout(() => setFavToast(''), 3000)
      onNeedLogin?.()
      return
    }
    const added = await toggleFavorite(user.id, property, favorites)
    setFavToast(added ? '❤️ Guardado en favoritos' : 'Eliminado de favoritos')
    setTimeout(() => setFavToast(''), 2500)
  }, [user, favorites, onNeedLogin])

  if (featured.length === 0) return null

  return (
    <section className="listings" id="rentals">
      {favToast && <div className="fav-toast">{favToast}</div>}
      <div className="container">
        <div className="section-head">
          <div>
            <h2>Explora propiedades en Santa Marta, Magdalena</h2>
            <p>Inmuebles verificados por nuestros asesores en las zonas más buscadas del Caribe colombiano.</p>
          </div>
          <button className="link-arrow" onClick={() => setPage && setPage('buy')}>Ver todas</button>
        </div>

        {/* Carousel wrapper */}
        <div className="featured-carousel-wrap">
          <button
            className="featured-carousel-nav prev"
            aria-label="Anterior"
            onClick={() => scrollRef.current?.scrollBy({ left: -(scrollRef.current.clientWidth * 0.8), behavior: 'smooth' })}
          >‹</button>

          <div className="featured-carousel-scroll" ref={scrollRef}>
            {featured.map(p => {
              const isFav = favorites.includes(String(p.id))
              return (
                <a
                  key={p.id}
                  href={propertyUrl(p)}
                  rel="noopener noreferrer"
                  className="featured-carousel-card card card-button"
                  aria-label={`Ver inmueble ${p.title}`}
                >
                  <div className="img" style={{ backgroundImage: "url('" + (p.image || '') + "')" }}>
                    <div className="card-tags-row">
                      {p.destacado_vip && (
                        <span className="tag tag-vip">
                          <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14l-5-4.87 7.1-1.01L12 2z"/></svg>
                          VIP
                        </span>
                      )}
                      {p.destacado && !p.destacado_vip && (
                        <span className="tag tag-dest">
                          <svg viewBox="0 0 24 24" fill="currentColor"><path d="M18 2H6v2H3v3a4 4 0 003.4 3.95A6 6 0 0011 14.91V17H8v2h8v-2h-3v-2.09a6 6 0 004.6-3.96A4 4 0 0021 7V4h-3V2zM6 8.83A2 2 0 015 7V6h1v2.83zM19 7a2 2 0 01-1 1.73V6h1v1z"/></svg>
                          Destacado
                        </span>
                      )}
                    </div>
                    <button
                      className={'heart heart-btn' + (isFav ? ' liked' : '')}
                      aria-label={isFav ? 'Quitar de favoritos' : 'Guardar en favoritos'}
                      onClick={(e) => handleFav(p, e)}
                    >
                      {isFav ? '♥' : '♡'}
                    </button>
                  </div>
                  <div className="body">
                    <div className="price">{p.price} <small>{p.currency}</small></div>
                    <div className="addr">{p.title || p.titulo || `${p.type || 'Inmueble'} en ${p.zone || 'Santa Marta'}`}</div>
                    <div className="zone">{p.zone || p.zona}</div>
                    <div className="specs">
                      {(p.specs || []).slice(0, 3).map((s, i) => (
                        <span key={i}>{specIcon(s)}<b>{s.value}</b> {s.label}</span>
                      ))}
                    </div>
                    {(p.codigo_interno || p.codigo || p.id) && <div className="card-code">🔖 {normalizeCode(p.codigo_interno || p.codigo || p.id)}</div>}
                  </div>
                </a>
              )
            })}
          </div>

          <button
            className="featured-carousel-nav next"
            aria-label="Siguiente"
            onClick={() => scrollRef.current?.scrollBy({ left: scrollRef.current.clientWidth * 0.8, behavior: 'smooth' })}
          >›</button>
        </div>
      </div>
    </section>
  )
}
