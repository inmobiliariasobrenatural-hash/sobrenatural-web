import { useMemo, useState, useEffect, useCallback, useRef } from 'react'
import { propertyUrl } from '../utils/slugify.js'
import { specIcon } from '../utils/specIcons.jsx'
import { subscribeFavorites, toggleFavorite } from '../services/favoritesService.js'

export default function DestacadosVIP({ userListings = [], setPage, user = null, onNeedLogin }) {
  const vipItems = useMemo(() => {
    return (userListings || [])
      .filter(l => l.destacado_vip && l.estado === 'aprobado')
      .map(l => ({ ...l, title: l.titulo || l.title }))
      .slice(0, 6)
  }, [userListings])

  // ── Favoritos ──────────────────────────────────────────────────────────────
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

  const trackRef = useRef(null)
  const scroll = (dir) => {
    if (!trackRef.current) return
    const card = trackRef.current.querySelector('.vip-card')
    const gap = 20
    const step = card ? card.offsetWidth + gap : 340
    trackRef.current.scrollBy({ left: dir * step, behavior: 'smooth' })
  }

  if (vipItems.length === 0) return null

  return (
    <section className="vip-section">
      {favToast && <div className="fav-toast">{favToast}</div>}
      <div className="container">
        <div className="section-head">
          <div>
            <div className="vip-badge-row">
              <span className="vip-badge">⭐ DESTACADOS VIP</span>
            </div>
            <h2>Propiedades exclusivas de la semana</h2>
            <p>Selección premium de inmuebles con máxima exposición en todos los portales.</p>
          </div>
          <button className="link-arrow" onClick={() => setPage && setPage('buy')}>Ver todas</button>
        </div>
        <div className="vip-carousel-wrapper">
          <button className="vip-carousel-btn vip-carousel-btn--prev" onClick={() => scroll(-1)} aria-label="Anterior">‹</button>
          <div className="vip-carousel-track" ref={trackRef}>
          {vipItems.map(p => {
            const isFav = favorites.includes(String(p.id))
            return (
              <a key={p.id} href={propertyUrl(p)} rel="noopener noreferrer" className="vip-card">
                <div className="vip-card-img" style={{ backgroundImage: "url('" + (p.image || '') + "')" }}>
                  <div className="vip-card-overlay">
                    <span className="vip-card-badge">⭐ VIP</span>
                  </div>
                  <button
                    className={'buy-heart vip-heart' + (isFav ? ' liked' : '')}
                    aria-label={isFav ? 'Quitar de favoritos' : 'Guardar en favoritos'}
                    onClick={(e) => handleFav(p, e)}
                  >
                    {isFav ? '♥' : '♡'}
                  </button>
                </div>
                <div className="vip-card-body">
                  <div className="vip-card-price">{p.price} <small>{p.currency}</small></div>
                  <div className="vip-card-title">{p.title || p.titulo || `${p.type || 'Inmueble'} en ${p.zone || 'Santa Marta'}`}</div>
                  <div className="vip-card-zone">📍 {p.zone || p.zona}</div>
                  <div className="vip-card-specs">
                    {(p.specs || []).slice(0, 3).map((s, i) => (
                      <span key={i}>{specIcon(s)}<b>{s.value}</b> {s.label}</span>
                    ))}
                  </div>
                </div>
              </a>
            )
          })}
          </div>
          <button className="vip-carousel-btn vip-carousel-btn--next" onClick={() => scroll(1)} aria-label="Siguiente">›</button>
        </div>
      </div>
    </section>
  )
}
