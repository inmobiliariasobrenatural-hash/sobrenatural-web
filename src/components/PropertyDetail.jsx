import { useState, useEffect, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { saveLead, trackView, getViewCount, getLeadCountAsync, triggerNotification } from '../utils/notify.js'
import { normalizeCode } from '../utils/normalizeCode.js'
import { subscribeFavorites, toggleFavorite } from '../services/favoritesService.js'

function normalizeForSimilar(l, src) {
  const specs = l.specs || []
  const bedSpec  = specs.find(s => /alc|hab|cuarto/i.test(s.label))
  const bathSpec = specs.find(s => /baño/i.test(s.label))
  const areaSpec = specs.find(s => s.label === 'm²' || s.label === 'mt²')
  return {
    id:    l.id,
    title: l.title || l.titulo || '',
    price: l.price,
    tag:   l.tag || ((l.negocio || l.operation) === 'arriendo' ? 'Arriendo' : 'En venta'),
    image: l.photos?.[0] || l.image || '',
    beds:  l.habitaciones || bedSpec?.value  || '—',
    baths: l.banos        || bathSpec?.value || '—',
    area:  l.area         || areaSpec?.value || '—',
    addr:  l.zone || l.zona || '',
    zone:  l.zone || l.zona || '',
    type:  l.type || l.tipo || '',
    _src:  src,
  }
}

function findFullProperty(id, extraListings = []) {
  return extraListings.find(p => String(p.id) === String(id)) || null
}

// Genera similares del pool real desde Firestore listings
function getSimilarProps(currentId, type, count = 5, firestoreListings = []) {
  const pool = firestoreListings
    .filter(l => l.estado === 'aprobado')
    .map(l => normalizeForSimilar(l, l._source || 'db'))
  const sameType = pool.filter(p => String(p.id) !== String(currentId) && p.type === type)
  const others   = pool.filter(p => String(p.id) !== String(currentId) && p.type !== type)
  const combined = [...sameType, ...others].sort(() => Math.random() - 0.5)
  return combined.slice(0, count)
}

const AMENITIES = ['Garaje', 'Piscina', 'Terraza', 'Zona verde', 'Seguridad 24h', 'Vista al mar']

// ── Photo Gallery Component ──────────────────────────────────────────────────
function PhotoGallery({ photos, mainImage, tag, tagClass }) {
  const allPhotos = (photos && photos.length > 0) ? photos : [mainImage].filter(Boolean)
  const [active, setActive] = useState(0)
  const [lightbox, setLightbox] = useState(false)

  const prev = useCallback(() => setActive(i => (i - 1 + allPhotos.length) % allPhotos.length), [allPhotos.length])
  const next = useCallback(() => setActive(i => (i + 1) % allPhotos.length), [allPhotos.length])

  // Keyboard navigation
  useEffect(() => {
    if (!lightbox) return
    const onKey = (e) => {
      if (e.key === 'ArrowLeft')  prev()
      if (e.key === 'ArrowRight') next()
      if (e.key === 'Escape')     setLightbox(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lightbox, prev, next])

  if (allPhotos.length === 0) return null

  return (
    <div className="pg-wrap">
      {/* Main image */}
      <div className="pg-main">
        <img
          src={allPhotos[active]}
          alt={`Foto ${active + 1}`}
          onClick={() => setLightbox(true)}
          className="pg-main-img"
        />
        <span className={'tag pg-tag ' + (/arriend|alquil|renta/i.test(tag || '') ? 'rent' : (/vendid|sold/i.test(tag || '') ? 'sold' : (/nuev/i.test(tag || '') ? 'new' : '')))}>{tag}</span>

        {/* Arrows */}
        {allPhotos.length > 1 && (
          <>
            <button className="pg-arrow pg-arrow-left"  onClick={prev} aria-label="Foto anterior">‹</button>
            <button className="pg-arrow pg-arrow-right" onClick={next} aria-label="Foto siguiente">›</button>
          </>
        )}

        {/* Counter */}
        {allPhotos.length > 1 && (
          <div className="pg-counter">{active + 1} / {allPhotos.length}</div>
        )}

        {/* Expand button */}
        <button className="pg-expand-btn" onClick={() => setLightbox(true)} title="Ver en pantalla completa">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>
          </svg>
          Ver {allPhotos.length} foto{allPhotos.length !== 1 ? 's' : ''}
        </button>
      </div>

      {/* Thumbnail strip (scroll horizontal) */}
      {allPhotos.length > 1 && (
        <div className="pg-thumbs-wrap">
          <div className="pg-thumbs">
            {allPhotos.map((src, i) => (
              <button
                key={i}
                className={'pg-thumb' + (i === active ? ' active' : '')}
                onClick={() => setActive(i)}
              >
                <img src={src} alt={`Thumb ${i + 1}`} />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Lightbox — rendered at document.body to avoid any stacking/overflow issues */}
      {lightbox && createPortal(
        <div className="photo-lightbox" onClick={() => setLightbox(false)}>
          <button className="photo-lb-close" onClick={() => setLightbox(false)}>✕</button>
          {allPhotos.length > 1 && (
            <button className="photo-lb-nav photo-lb-prev" onClick={e => { e.stopPropagation(); prev() }}>‹</button>
          )}
          <img src={allPhotos[active]} alt={`Foto ${active + 1}`} onClick={e => e.stopPropagation()} />
          {allPhotos.length > 1 && (
            <button className="photo-lb-nav photo-lb-next" onClick={e => { e.stopPropagation(); next() }}>›</button>
          )}
          <div className="photo-lb-counter">{active + 1} / {allPhotos.length}</div>
        </div>,
        document.body
      )}
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════════════
// ── Leaflet Map Component ────────────────────────────────────────────────────
function PropertyMap({ lat, lng, zone }) {
  const mapRef = useRef(null)
  const mapObj = useRef(null)
  // Default coords: Santa Marta
  const coordLat = parseFloat(lat) || 11.2408
  const coordLng = parseFloat(lng) || -74.2110

  useEffect(() => {
    if (!window.L || !mapRef.current || mapObj.current) return
    const map = window.L.map(mapRef.current, { scrollWheelZoom: false }).setView([coordLat, coordLng], lat ? 15 : 13)
    window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map)
    const icon = window.L.divIcon({
      className: '',
      html: '<div style="background:#D92228;width:32px;height:32px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.3)"></div>',
      iconSize: [32, 32],
      iconAnchor: [16, 32],
    })
    window.L.marker([coordLat, coordLng], { icon })
      .addTo(map)
      .bindPopup(`<b>${zone || 'Propiedad'}</b><br>Grupo Sobrenatural Inmobiliaria`)
      .openPopup()
    mapObj.current = map

    // If no coords, try geocoding from zone
    if (!lat && zone) {
      const query = encodeURIComponent(zone + ', Santa Marta, Colombia')
      fetch(`https://nominatim.openstreetmap.org/search?q=${query}&format=json&limit=1`)
        .then(r => r.json())
        .then(data => {
          if (data?.[0] && mapObj.current) {
            const gLat = parseFloat(data[0].lat)
            const gLng = parseFloat(data[0].lon)
            mapObj.current.setView([gLat, gLng], 14)
            window.L.marker([gLat, gLng], { icon }).addTo(mapObj.current)
              .bindPopup(zone || 'Propiedad').openPopup()
          }
        })
        .catch(() => {}) // silent fail
    }

    return () => { map.remove(); mapObj.current = null }
  }, [coordLat, coordLng, zone, lat])

  return (
    <div>
      <div ref={mapRef} style={{ height: '260px', borderRadius: '10px', overflow: 'hidden', zIndex: 1 }} />
      {!lat && (
        <p style={{ fontSize: '12px', color: 'var(--muted)', marginTop: '8px' }}>
          📍 Ubicación aproximada. Coordenadas exactas disponibles al contactar al agente.
        </p>
      )}
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════════════
export default function PropertyDetail({ property, onBack, onSelectProperty, user = null, onNeedLogin, userListings = [] }) {
  const [favorites, setFavorites]     = useState([])
  const [favToast,  setFavToast]      = useState('')
  const similarScrollRef = useRef(null)
  const contactCardRef   = useRef(null)
  const [openSection, setOpenSection] = useState(null)
  const [contactForm, setContactForm] = useState({
    name: '', email: '', phone: '',
    msg: 'Estoy interesado en ' + (property.title || property.titulo) + '.',
  })
  const [contactStatus, setContactStatus] = useState(null)  // null | 'sending' | 'ok' | 'error'
  const [viewCount, setViewCount]         = useState(0)
  const [leadCount, setLeadCount]         = useState(0)
  const [overlayTop, setOverlayTop]       = useState(64)

  // Block body scroll while overlay is open; measure header height
  useEffect(() => {
    const header = document.querySelector('.header')
    if (header) setOverlayTop(Math.round(header.getBoundingClientRect().bottom))
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [])

  // Track view on mount
  useEffect(() => {
    const vc = trackView(property.id)
    setViewCount(vc)
    getLeadCountAsync(property.id).then(setLeadCount)
  }, [property.id])

  const scrollToContact = () => {
    contactCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    setTimeout(() => contactCardRef.current?.querySelector('input')?.focus(), 400)
  }

  const toggleSection = (s) => setOpenSection(v => v === s ? null : s)

  // Favoritos reales: persisten en la cuenta del usuario (Firestore)
  useEffect(() => {
    if (!user?.id) { setFavorites([]); return }
    return subscribeFavorites(user.id, setFavorites)
  }, [user?.id])

  const isFav = (id) => favorites.includes(String(id))
  const toggleFav = async (prop) => {
    if (!user?.id) {
      setFavToast('Inicia sesión para guardar tus favoritos')
      setTimeout(() => setFavToast(''), 2600)
      onNeedLogin?.()
      return
    }
    try {
      const added = await toggleFavorite(user.id, prop, favorites)
      setFavToast(added ? '❤️ Guardado en favoritos' : 'Quitado de favoritos')
    } catch {
      setFavToast('No se pudo guardar. Intenta de nuevo.')
    }
    setTimeout(() => setFavToast(''), 2000)
  }

  // Auto-slide similar properties every 4 seconds
  useEffect(() => {
    const el = similarScrollRef.current
    if (!el) return
    const id = setInterval(() => {
      const maxScroll = el.scrollWidth - el.clientWidth
      if (el.scrollLeft >= maxScroll - 4) {
        el.scrollTo({ left: 0, behavior: 'smooth' })
      } else {
        el.scrollBy({ left: 260, behavior: 'smooth' })
      }
    }, 4000)
    return () => clearInterval(id)
  }, [])

  // ── Compartir ────────────────────────────────────────────────────────────
  const [shareOpen,   setShareOpen]   = useState(false)
  const [copyDone,    setCopyDone]    = useState(false)
  const shareRef = useRef(null)

  useEffect(() => {
    if (!shareOpen) return
    const close = (e) => { if (shareRef.current && !shareRef.current.contains(e.target)) setShareOpen(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [shareOpen])

  const shareUrl = window.location.href
  const shareTitle = property.title || property.titulo || 'Inmueble en Santa Marta'

  const handleCopy = () => {
    navigator.clipboard?.writeText(shareUrl).then(() => {
      setCopyDone(true); setTimeout(() => setCopyDone(false), 2000)
    }).catch(() => {
      const ta = document.createElement('textarea'); ta.value = shareUrl
      document.body.appendChild(ta); ta.select(); document.execCommand('copy')
      document.body.removeChild(ta)
      setCopyDone(true); setTimeout(() => setCopyDone(false), 2000)
    })
  }

  const handleShareWA = () => {
    const msg = `${shareTitle}\n${property.price} ${property.currency || 'COP'}\n📍 ${property.zone || property.zona || 'Santa Marta'}\n\n${shareUrl}`
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank')
    setShareOpen(false)
  }

  const handleNativeShare = () => {
    navigator.share?.({ title: shareTitle, url: shareUrl }).catch(() => {})
    setShareOpen(false)
  }

  // Contact form submit
  const handleContactSubmit = (e) => {
    e.preventDefault()
    const phoneDigits = (contactForm.phone || '').replace(/\D/g, '')
    if (!contactForm.name.trim() || phoneDigits.length < 7) {
      setContactStatus('error')
      return
    }
    setContactStatus('sending')
    const lead = {
      propertyId:    String(property.id),
      propertyTitle: property.title || property.titulo,
      propertyCodigo: property.codigo_interno || property.codigo || property.id || '',
      ...contactForm,
    }
    saveLead(lead)
    triggerNotification('lead', lead)
    setLeadCount(c => c + 1)
    setContactStatus('ok')
    setContactForm(f => ({ ...f, name: '', email: '', phone: '' }))
    setTimeout(() => setContactStatus(null), 5000)
  }

  // Derived info — search by label to be robust against ordering differences
  const specs    = property.specs || []
  const bedSpec  = specs.find(s => /alc|hab|cuarto/i.test(s.label)) || specs.find(s => !/baño|m²|mt|estac|garaj/i.test(s.label) && /^\d+$/.test(String(s.value)))
  const bathSpec = specs.find(s => /baño/i.test(s.label))
  const areaSpec = specs.find(s => s.label === 'm²' || s.label === 'mt²')
  const beds     = property.habitaciones || bedSpec?.value  || '—'
  const baths    = property.banos        || bathSpec?.value || '—'
  const area     = property.area         || areaSpec?.value || '—'
  const priceNum = parseInt(String(property.price).replace(/\D/g, '')) || 0
  const pricePerM2 = area !== '—' ? Math.round(priceNum / parseInt(area)).toLocaleString('es-CO') : '—'
  const monthlyEst = priceNum > 0 ? Math.round(priceNum * 0.007).toLocaleString('es-CO') : '—'

  // Extra amenities from specs — exclude the ones already shown above
  const extras = specs.filter(s => {
    if (!s.value) return false
    if (/baño|m²|mt²/i.test(s.label)) return false
    if (/alc|hab|cuarto/i.test(s.label)) return false
    return true
  })

  return createPortal(
    <div className="detail-overlay" style={{ top: overlayTop }}>
      {favToast && <div className="fav-toast">{favToast}</div>}
      {/* Sticky top bar */}
      <div className="detail-topbar">
        <button className="detail-back-btn" onClick={onBack}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>
          Volver
        </button>
        <div className="detail-topbar-actions">
          <button className={'detail-action-btn' + (isFav(property.id) ? ' saved' : '')} onClick={() => toggleFav(property)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill={isFav(property.id) ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
            {isFav(property.id) ? 'Guardado' : 'Guardar'}
          </button>
          <div className="detail-share-wrap" ref={shareRef}>
            <button className="detail-action-btn" onClick={() => setShareOpen(v => !v)}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
              Compartir
            </button>
            {shareOpen && (
              <div className="detail-share-dropdown">
                <button className="detail-share-opt" onClick={handleCopy}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                  {copyDone ? '✓ Enlace copiado' : 'Copiar enlace'}
                </button>
                <button className="detail-share-opt detail-share-wa" onClick={handleShareWA}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M20.5 3.5A11 11 0 0 0 3.4 17l-1.4 5 5.2-1.4a11 11 0 0 0 16.3-9.5c0-2.9-1.2-5.7-3-7.6z"/></svg>
                  WhatsApp
                </button>
                {!!navigator.share && (
                  <button className="detail-share-opt" onClick={handleNativeShare}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>
                    Más opciones
                  </button>
                )}
              </div>
            )}
          </div>
          <button className="detail-contact-btn detail-contact-btn--desktop" onClick={scrollToContact}>Contactar agente</button>
        </div>
      </div>

      {/* Barra fija inferior — solo móvil */}
      <div className="detail-mobile-cta">
        <button className="detail-mob-btn detail-mob-contactar" onClick={scrollToContact}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
          Contactar
        </button>
        <a className="detail-mob-btn detail-mob-llamar" href="tel:+573004994252">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12 19.79 19.79 0 0 1 1.61 3.4 2 2 0 0 1 3.6 1.21h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.85a16 16 0 0 0 6.16 6.16l.97-.98a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7a2 2 0 0 1 1.72 2.02z"/></svg>
          Llamar
        </a>
        <a className="detail-mob-btn detail-mob-whatsapp" href={`https://wa.me/573004994252?text=${encodeURIComponent('Hola, estoy interesado en el inmueble #' + normalizeCode(property.codigo_interno || property.codigo || property.id) + ' — ' + (property.title || property.titulo) + '. ¿Pueden darme más información?')}`} target="_blank" rel="noreferrer">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M20.5 3.5A11 11 0 0 0 3.4 17l-1.4 5 5.2-1.4a11 11 0 0 0 16.3-9.5c0-2.9-1.2-5.7-3-7.6zm-8.6 16.9a9.1 9.1 0 0 1-4.6-1.3l-.3-.2-3.1.8.8-3-.2-.3a9.1 9.1 0 1 1 7.4 4zm5-6.8c-.3-.1-1.6-.8-1.9-.9s-.4-.1-.6.1-.7.9-.9 1.1-.3.2-.6.1a7.4 7.4 0 0 1-2.2-1.3 8.2 8.2 0 0 1-1.5-1.9c-.2-.3 0-.4.1-.6l.4-.4c.1-.1.2-.3.3-.4s0-.3 0-.5-.6-1.6-.8-2.1-.5-.5-.6-.5H8c-.2 0-.5.1-.8.4a2.9 2.9 0 0 0-.9 2.1 5 5 0 0 0 1 2.7 11.2 11.2 0 0 0 4.3 3.8c.6.3 1.1.5 1.5.6a3.6 3.6 0 0 0 1.6.1 2.7 2.7 0 0 0 1.7-1.2 2.1 2.1 0 0 0 .2-1.2c-.1-.2-.3-.3-.6-.4z"/></svg>
          Whatsapp
        </a>
      </div>

      {/* Main scroll area */}
      <div className="detail-scroll">
        <div className="detail-layout">

          {/* ── LEFT / MAIN COLUMN ── */}
          <div className="detail-main">

            {/* Breadcrumb SEO */}
            {(() => {
              const op = (property.operation || property.negocio || 'venta').toLowerCase()
              const opLabel = op === 'arriendo' ? 'Arriendo' : 'Venta'
              const tipo = property.type || property.tipo || 'Propiedad'
              const zona = (property.zone || property.zona || 'Santa Marta').split(',')[0].trim()
              const ciudad = property.city || 'Santa Marta'
              const listingsUrl = op === 'arriendo' ? 'https://sobrenaturalinmobiliaria.com/arrendar' : 'https://sobrenaturalinmobiliaria.com/comprar'
              const crumbs = [
                { label: 'Inicio',                                         home: true },
                { label: tipo + 's',                                       filter: { type: tipo } },
                { label: opLabel,                                          filter: { type: tipo } },
                { label: ciudad,                                           filter: { type: tipo } },
                { label: zona,                                             filter: { type: tipo, zone: zona } },
                { label: `${tipo}s en ${opLabel} en ${zona}, ${ciudad}`,  current: true },
              ]
              const schema = {
                '@context': 'https://schema.org',
                '@type': 'BreadcrumbList',
                itemListElement: [
                  { '@type': 'ListItem', position: 1, name: 'Inicio',       item: 'https://sobrenaturalinmobiliaria.com/' },
                  { '@type': 'ListItem', position: 2, name: tipo + 's',     item: listingsUrl },
                  { '@type': 'ListItem', position: 3, name: opLabel,        item: listingsUrl },
                  { '@type': 'ListItem', position: 4, name: ciudad,         item: listingsUrl },
                  { '@type': 'ListItem', position: 5, name: zona,           item: listingsUrl },
                  { '@type': 'ListItem', position: 6, name: `${tipo}s en ${opLabel} en ${zona}, ${ciudad}` },
                ],
              }
              return (
                <>
                  <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
                  <nav className="detail-breadcrumb" aria-label="Breadcrumb">
                    {crumbs.map((c, i) => (
                      <span key={i} className="detail-bc-item">
                        {i > 0 && <span className="detail-bc-sep">›</span>}
                        {c.home
                          ? <a className="detail-bc-link" href="/">Inicio</a>
                          : c.filter
                          ? <button className="detail-bc-link detail-bc-btn" onClick={() => { sessionStorage.setItem('sn_bc_filter', JSON.stringify(c.filter)); onBack(); }}>{c.label}</button>
                          : <span className="detail-bc-current">{c.label}</span>
                        }
                      </span>
                    ))}
                  </nav>
                </>
              )
            })()}

            {/* Gallery */}
            <PhotoGallery
              photos={property.photos}
              mainImage={property.image}
              tag={property.tag}
              tagClass={property.tagClass}
            />

            {/* Header info */}
            <div className="detail-header-info">
              <div className="detail-price">{property.price} <small>{property.currency}</small></div>
              <div className="detail-specs-row">
                <span><b>{beds}</b> hab.</span>
                <span className="detail-sep">·</span>
                <span><b>{baths}</b> baños</span>
                <span className="detail-sep">·</span>
                <span><b>{area}</b> m²</span>
                {extras.map((e, i) => (
                  <span key={i}><span className="detail-sep">·</span> {e.value} {e.label}</span>
                ))}
              </div>
              <div className="detail-address">{property.title || property.titulo} — {property.zone}</div>
              <div className="detail-code-inline">
                Código: <b>#{normalizeCode(property.codigo_interno || property.codigo || property.id)}</b>
                {property.codigo_importacion && (
                  <span className="detail-code-imp" title="Código de la plataforma de origen">
                    &nbsp;· Imp. <b>{property.codigo_importacion}</b>
                  </span>
                )}
              </div>
              <div className="detail-monthly">Cuota est. <b>${monthlyEst} COP/mes</b> <button className="detail-preapprove">Pre-aprobar</button></div>
            </div>

            {/* Feature tags */}
            <div className="detail-tags-row">
              {AMENITIES.slice(0, 5).map(a => (
                <span key={a} className="detail-feature-tag">{a}</span>
              ))}
              {extras.map((e, i) => (
                <span key={'ex' + i} className="detail-feature-tag">{e.value} {e.label}</span>
              ))}
            </div>

            {/* Property data grid */}
            <div className="detail-data-grid">
              <div className="detail-data-item">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="1.8"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
                <div><small>Tipo</small><b>Vivienda familiar</b></div>
              </div>
              <div className="detail-data-item">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="1.8"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                <div><small>En vitrina</small><b>9 días</b></div>
              </div>
              <div className="detail-data-item">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="1.8"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                <div><small>Precio/m²</small><b>${pricePerM2} COP</b></div>
              </div>
              <div className="detail-data-item">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="1.8"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>
                <div><small>Parqueaderos</small><b>2 cubiertos</b></div>
              </div>
            </div>

            {/* Action buttons */}
            <div className="detail-action-row">
              <a
                href={`https://wa.me/573004994252?text=${encodeURIComponent('Hola, tengo una pregunta sobre el inmueble: ' + (property.title || property.titulo || 'inmueble en Santa Marta') + '. ¿Podrían ayudarme?')}`}
                target="_blank" rel="noopener noreferrer"
                className="detail-ask-btn"
              >Hacer una pregunta</a>
              <button className="detail-compare-btn">Comparar inmueble</button>
            </div>

            {/* Stats */}
            <div className="detail-stats">
              <span>👁️ <b>{viewCount.toLocaleString('es-CO')}</b> vistas</span>
              <span>·</span>
              <span>💬 <b>{leadCount}</b> {leadCount === 1 ? 'consulta' : 'consultas'}</span>
              <span>·</span>
              <span>{isFav(property.id) ? '❤️ Guardado' : 'Actualizado hoy'}</span>
            </div>

            {/* Accordion sections */}
            <div className="detail-accordions">

              {/* Description accordion */}
              {(property.descripcion || property.description) && (
                <div className="detail-accordion">
                  <button className="detail-accordion-btn" onClick={() => toggleSection('descripcion')}>
                    <span>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                      Descripción
                    </span>
                    <span className="detail-accordion-caret">{openSection === 'descripcion' ? '▲' : '▾'}</span>
                  </button>
                  {openSection === 'descripcion' && (
                    <div className="detail-accordion-body">
                      <p className="detail-description-text">
                        {property.descripcion || property.description}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Amenities accordion */}
              {property.amenidades && property.amenidades.length > 0 && (
                <div className="detail-accordion">
                  <button className="detail-accordion-btn" onClick={() => toggleSection('amenidades')}>
                    <span>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
                      Características y amenidades
                    </span>
                    <span className="detail-accordion-caret">{openSection === 'amenidades' ? '▲' : '▾'}</span>
                  </button>
                  {openSection === 'amenidades' && (
                    <div className="detail-accordion-body">
                      <div className="detail-amenities-grid">
                        {property.amenidades.map((a, i) => (
                          <span key={i} className="detail-amenity-item">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                            {a}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="detail-accordion">
                <button className="detail-accordion-btn" onClick={() => toggleSection('details')}>
                  <span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                    Detalles del inmueble
                  </span>
                  <span className="detail-accordion-caret">{openSection === 'details' ? '▲' : '▾'}</span>
                </button>
                {openSection === 'details' && (
                  <div className="detail-accordion-body">
                    <div className="detail-accordion-grid">
                      <div><small>Tipo de propiedad</small><span>Vivienda familiar</span></div>
                      <div><small>Área construida</small><span>{area} m²</span></div>
                      <div><small>Habitaciones</small><span>{beds}</span></div>
                      <div><small>Baños</small><span>{baths}</span></div>
                      <div><small>Precio por m²</small><span>${pricePerM2} COP</span></div>
                      <div><small>Estrato</small><span>3</span></div>
                      <div><small>Estado</small><span>Usado en buen estado</span></div>
                      <div><small>Antiguedad</small><span>5-10 años</span></div>
                    </div>
                  </div>
                )}
              </div>

              <div className="detail-accordion">
                <button className="detail-accordion-btn" onClick={() => toggleSection('payment')}>
                  <span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>
                    Cuota mensual estimada
                  </span>
                  <span className="detail-accordion-caret">{openSection === 'payment' ? '▲' : '▾'}</span>
                </button>
                {openSection === 'payment' && (
                  <div className="detail-accordion-body">
                    <div className="detail-payment-box">
                      <div className="detail-payment-amount">${monthlyEst} <small>COP/mes</small></div>
                      <p>Estimado con financiación del 70%, tasa 12% EA, plazo 15 años. Los valores reales dependen de la entidad financiera.</p>
                      <button className="detail-preapprove-full">Consultar pre-aprobación</button>
                    </div>
                  </div>
                )}
              </div>

              <div className="detail-accordion">
                <button className="detail-accordion-btn" onClick={() => toggleSection('location')}>
                  <span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                    Zona y barrio
                  </span>
                  <span className="detail-accordion-caret">{openSection === 'location' ? '▲' : '▾'}</span>
                </button>
                {openSection === 'location' && (
                  <div className="detail-accordion-body">
                    <PropertyMap lat={property.lat} lng={property.lng} zone={property.zone} />
                    <div className="detail-accordion-grid" style={{marginTop:'14px'}}>
                      <div><small>Ciudad</small><span>Santa Marta</span></div>
                      <div><small>Departamento</small><span>Magdalena</span></div>
                      <div><small>Estrato</small><span>3-4</span></div>
                      <div><small>Zona</small><span>{property.zone.split(',')[0]}</span></div>
                    </div>
                  </div>
                )}
              </div>

              <div className="detail-accordion">
                <button className="detail-accordion-btn" onClick={() => toggleSection('history')}>
                  <span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
                    Historial de precios
                  </span>
                  <span className="detail-accordion-caret">{openSection === 'history' ? '▲' : '▾'}</span>
                </button>
                {openSection === 'history' && (
                  <div className="detail-accordion-body">
                    <table className="detail-history-table">
                      <thead><tr><th>Fecha</th><th>Evento</th><th>Precio</th></tr></thead>
                      <tbody>
                        <tr>
                          <td>{property.createdAt?.toDate
                            ? new Date(property.createdAt.toDate()).toLocaleDateString('es-CO', { year: 'numeric', month: 'short' })
                            : property.createdAt
                              ? new Date(property.createdAt).toLocaleDateString('es-CO', { year: 'numeric', month: 'short' })
                              : 'Sin fecha'}
                          </td>
                          <td>Listado activo</td>
                          <td>{property.price} {property.currency || 'COP'}</td>
                        </tr>
                      </tbody>
                    </table>
                    <p style={{ fontSize: '0.78rem', color: 'var(--muted)', marginTop: 8 }}>El historial de precios se registrará automáticamente con cada actualización.</p>
                  </div>
                )}
              </div>

            </div>

            {/* Similar homes */}
            <div className="detail-similar">
              <h3>Inmuebles similares</h3>
              <div className="detail-similar-slider">
                <button
                  type="button"
                  className="detail-similar-nav prev"
                  onClick={() => similarScrollRef.current?.scrollBy({ left: -260, behavior: 'smooth' })}
                  aria-label="Anterior"
                >‹</button>
                <div className="detail-similar-scroll" ref={similarScrollRef}>
                  {getSimilarProps(property.id, property.type, 5, userListings).map(s => {
                    const fallback = 'https://images.unsplash.com/photo-1568605114967-8130f3a36994?auto=format&fit=crop&w=600&q=60'
                    const imgSrc = s.image || fallback
                    return (
                      <div
                        key={s.id}
                        className="detail-similar-card"
                        style={{ cursor: onSelectProperty ? 'pointer' : 'default' }}
                        onClick={() => {
                          if (!onSelectProperty) return
                          const full = findFullProperty(s.id, userListings)
                          if (full) onSelectProperty(full)
                        }}
                      >
                        <div className="detail-similar-img">
                          <img
                            src={imgSrc}
                            alt={s.zone || 'Inmueble'}
                            loading="lazy"
                            onError={(e) => { e.currentTarget.src = fallback }}
                          />
                          <span className="tag">{s.tag}</span>
                          <button
                            className={'buy-heart' + (isFav(s.id) ? ' liked' : '')}
                            onClick={(e) => { e.stopPropagation(); toggleFav(s) }}
                            aria-label="Guardar"
                          >{isFav(s.id) ? '♥' : '♡'}</button>
                        </div>
                        <div className="detail-similar-body">
                          <div className="detail-similar-price">{s.price} <small>COP</small></div>
                          {s.title && <div className="detail-similar-title">{s.title}</div>}
                          <div className="detail-similar-specs">{s.beds} hab · {s.baths} baños · {s.area} m²</div>
                          <div className="detail-similar-zone">📍 {s.zone}</div>
                        </div>
                      </div>
                    )
                  })}
                </div>
                <button
                  type="button"
                  className="detail-similar-nav next"
                  onClick={() => similarScrollRef.current?.scrollBy({ left: 260, behavior: 'smooth' })}
                  aria-label="Siguiente"
                >›</button>
              </div>
            </div>

            {/* Agent info */}
            <div className="detail-agent-block">
              <div className="detail-agent-avatar detail-agent-logo-wrap" style={{ background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid var(--line)' }}>
                <img src="/logo-sobrenatural.png" alt="Grupo Sobrenatural" style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '4px' }} />
              </div>
              <div className="detail-agent-info">
                <div className="detail-agent-name">Grupo Sobrenatural Inmobiliaria</div>
                <div className="detail-agent-sub">Inmobiliaria líder en Santa Marta · Colombia</div>
                <div className="detail-agent-chips">
                  <span className="chip">Verificado</span>
                  <span className="chip">+6 años</span>
                  <span className="chip">NIT 901831951-3</span>
                </div>
              </div>
              <a className="detail-agent-call" href="tel:+573004994252">Llamar</a>
            </div>

          </div>

          {/* ── RIGHT SIDEBAR ── */}
          <div className="detail-sidebar">

            {/* Price summary card */}
            <div className="detail-sb-price-card">
              <div className="detail-sb-price">{property.price} <small>{property.currency || 'COP'}</small></div>
              <div className="detail-sb-specs">
                {beds !== '—' && <span><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>{beds} hab.</span>}
                {baths !== '—' && <span><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12V6a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v6"/><rect x="2" y="12" width="20" height="5" rx="2"/><path d="M6 19v2M18 19v2"/></svg>{baths} baños</span>}
                {area !== '—' && <span><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/></svg>{area} m²</span>}
              </div>
              {property.zone && (
                <div className="detail-sb-zone">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                  {property.zone}
                </div>
              )}
              <div className="detail-sb-cod">
                Cód. #{normalizeCode(property.codigo_interno || property.codigo || property.id)}
                {property.codigo_importacion && (
                  <span className="detail-code-imp"> · Imp. {property.codigo_importacion}</span>
                )}
              </div>
            </div>

            {/* WhatsApp CTA */}
            <a
              href={`https://wa.me/573004994252?text=${encodeURIComponent('Hola, estoy interesado en el inmueble #' + normalizeCode(property.codigo_interno || property.codigo || property.id) + ' — ' + (property.title || property.titulo) + '. ¿Pueden darme más información?')}`}
              target="_blank"
              rel="noreferrer"
              className="detail-sb-wa"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M20.5 3.5A11 11 0 0 0 3.4 17l-1.4 5 5.2-1.4a11 11 0 0 0 16.3-9.5c0-2.9-1.2-5.7-3-7.6zm-8.6 16.9a9.1 9.1 0 0 1-4.6-1.3l-.3-.2-3.1.8.8-3-.2-.3a9.1 9.1 0 1 1 7.4 4zm5-6.8c-.3-.1-1.6-.8-1.9-.9s-.4-.1-.6.1-.7.9-.9 1.1-.3.2-.6.1a7.4 7.4 0 0 1-2.2-1.3 8.2 8.2 0 0 1-1.5-1.9c-.2-.3 0-.4.1-.6l.4-.4c.1-.1.2-.3.3-.4s0-.3 0-.5-.6-1.6-.8-2.1-.5-.5-.6-.5H8c-.2 0-.5.1-.8.4a2.9 2.9 0 0 0-.9 2.1 5 5 0 0 0 1 2.7 11.2 11.2 0 0 0 4.3 3.8c.6.3 1.1.5 1.5.6a3.6 3.6 0 0 0 1.6.1 2.7 2.7 0 0 0 1.7-1.2 2.1 2.1 0 0 0 .2-1.2c-.1-.2-.3-.3-.6-.4z"/></svg>
              Consultar por WhatsApp
            </a>

            <a href="tel:+573004994252" className="detail-sb-call">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12 19.79 19.79 0 0 1 1.61 3.4 2 2 0 0 1 3.6 1.21h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.85a16 16 0 0 0 6.16 6.16l.97-.98a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7a2 2 0 0 1 1.72 2.02z"/></svg>
              300 499 4252
            </a>

            {/* Contact form */}
            <div className="detail-contact-card" ref={contactCardRef}>
              <div className="detail-contact-title">Solicitar información</div>
              <input
                className="detail-contact-input"
                placeholder="Nombre completo *"
                value={contactForm.name}
                onChange={e => setContactForm(f => ({...f, name: e.target.value}))}
              />
              <input
                className="detail-contact-input"
                placeholder="Correo electrónico"
                type="email"
                value={contactForm.email}
                onChange={e => setContactForm(f => ({...f, email: e.target.value}))}
              />
              <input
                className="detail-contact-input"
                placeholder="Teléfono *"
                type="tel"
                value={contactForm.phone}
                onChange={e => setContactForm(f => ({...f, phone: e.target.value}))}
              />
              <textarea
                className="detail-contact-textarea"
                rows={3}
                placeholder="Mensaje (opcional)"
                value={contactForm.msg}
                onChange={e => setContactForm(f => ({...f, msg: e.target.value}))}
              />
              {contactStatus === 'ok' ? (
                <div className="detail-contact-success">
                  ✅ ¡Mensaje enviado! Un agente te contactará pronto.
                </div>
              ) : (
                <>
                  {contactStatus === 'error' && (
                    <p className="detail-contact-error">Ingresa tu nombre y un teléfono válido (mínimo 7 dígitos).</p>
                  )}
                  <button
                    className="detail-contact-submit"
                    onClick={handleContactSubmit}
                    disabled={contactStatus === 'sending'}
                  >
                    {contactStatus === 'sending' ? 'Enviando…' : 'Enviar consulta'}
                  </button>
                </>
              )}
              <p className="detail-contact-legal">Al continuar, acepta recibir comunicaciones de Grupo Sobrenatural sobre este inmueble.</p>
            </div>

            {/* Agent card */}
            <div className="detail-sb-agent">
              <div className="detail-sb-agent-av" style={{ background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1.5px solid var(--line)', borderRadius: '50%', overflow: 'hidden' }}>
                <img src="/logo-sobrenatural.png" alt="Grupo Sobrenatural" style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '4px' }} />
              </div>
              <div>
                <div className="detail-sb-agent-name">Grupo Sobrenatural Inmobiliaria</div>
                <div className="detail-sb-agent-sub">Santa Marta, Colombia · +6 años</div>
                <div style={{ display:'flex', gap: 6, marginTop: 6 }}>
                  <span className="chip">Verificado</span>
                  <span className="chip">+300 propiedades</span>
                </div>
              </div>
            </div>

          </div>

        </div>
      </div>
    </div>,
    document.body
  )
}
