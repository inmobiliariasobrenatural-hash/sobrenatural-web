import { useState, useRef, useCallback, useEffect } from 'react'
import { triggerNotification, getViewCount, prefetchLeadCounts } from '../utils/notify.js'
import { wasiListings } from '../data/wasiListings.js'
import AuthorizationModal from './AuthorizationModal.jsx'
import PortalShowcase from './PortalShowcase.jsx'
import { propertyUrl } from '../utils/slugify.js'
import { specIcon } from '../utils/specIcons.jsx'

// ── Constants ────────────────────────────────────────────────────────────────
const PROPERTY_TYPES = [
  'Apartamento', 'Casa', 'Apartaestudio', 'Local comercial',
  'Lote / Terreno', 'Finca / Cabaña', 'Bodega', 'Penthouse', 'Otro',
]
const ESTADOS  = ['Usado', 'Nuevo', 'En construcción', 'Sobre planos']
const ESTRATOS = ['Sin estrato', '1', '2', '3', '4', '5', '6']

const AMENITIES_LIST = [
  // Internas
  { key: 'piscina',       label: 'Piscina',             group: 'Áreas comunes' },
  { key: 'gimnasio',      label: 'Gimnasio',            group: 'Áreas comunes' },
  { key: 'salon',         label: 'Salón comunal',       group: 'Áreas comunes' },
  { key: 'terraza',       label: 'Terraza',             group: 'Áreas comunes' },
  { key: 'bbq',           label: 'BBQ / Parrilla',      group: 'Áreas comunes' },
  { key: 'jacuzzi',       label: 'Jacuzzi',             group: 'Áreas comunes' },
  { key: 'ascensor',      label: 'Ascensor',            group: 'Edificio' },
  { key: 'vigilancia',    label: 'Vigilancia 24h',      group: 'Edificio' },
  { key: 'planta',        label: 'Planta eléctrica',    group: 'Edificio' },
  { key: 'urbanizacion',  label: 'Urb. cerrada',        group: 'Edificio' },
  { key: 'deposito',      label: 'Depósito',            group: 'Edificio' },
  { key: 'balcon',        label: 'Balcón',              group: 'Unidad' },
  { key: 'aire',          label: 'Aire acondicionado',  group: 'Unidad' },
  { key: 'amoblado',      label: 'Amoblado',            group: 'Unidad' },
  { key: 'vista_mar',     label: 'Vista al mar',        group: 'Unidad' },
  { key: 'turismo',       label: 'Permiso turístico',   group: 'Unidad' },
]
const PLACEHOLDER_IMGS = [
  'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=900&q=60',
  'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=900&q=60',
  'https://images.unsplash.com/photo-1560185127-6ed189bf02f4?auto=format&fit=crop&w=900&q=60',
  'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=60',
  'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=900&q=60',
]

// ── Image compression (canvas) ────────────────────────────────────────────────
function compressImage(file, maxPx = 1200, quality = 0.75) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = reject
    reader.onload = (ev) => {
      const img = new Image()
      img.onerror = reject
      img.onload = () => {
        let { width, height } = img
        if (width > maxPx || height > maxPx) {
          if (width > height) { height = Math.round(height * maxPx / width); width = maxPx }
          else                { width = Math.round(width * maxPx / height); height = maxPx }
        }
        const canvas = document.createElement('canvas')
        canvas.width  = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, width, height)
        resolve(canvas.toDataURL('image/jpeg', quality))
      }
      img.src = ev.target.result
    }
    reader.readAsDataURL(file)
  })
}

function formatCOP(raw) {
  const n = parseInt(String(raw).replace(/\D/g, ''), 10)
  if (isNaN(n)) return raw
  return '$' + n.toLocaleString('es-CO')
}
function randomImg() {
  return PLACEHOLDER_IMGS[Math.floor(Math.random() * PLACEHOLDER_IMGS.length)]
}

// ════════════════════════════════════════════════════════════════════════════
//  PHOTO UPLOADER COMPONENT
// ════════════════════════════════════════════════════════════════════════════
function PhotoUploader({ photos, onPhotosChange }) {
  const [dragging, setDragging]     = useState(false)
  const [converting, setConverting] = useState(false)
  const [lightbox, setLightbox]     = useState(null)  // index of photo to show full-screen
  const inputRef = useRef()

  const processFiles = useCallback(async (files) => {
    const imageFiles = Array.from(files).filter(f => f.type.startsWith('image/'))
    if (!imageFiles.length) return
    setConverting(true)
    try {
      const compressed = await Promise.all(imageFiles.map(f => compressImage(f)))
      onPhotosChange(prev => [...prev, ...compressed])
    } finally {
      setConverting(false)
    }
  }, [onPhotosChange])

  const handleInputChange = (e) => {
    if (e.target.files?.length) processFiles(e.target.files)
    e.target.value = ''
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    if (e.dataTransfer.files?.length) processFiles(e.dataTransfer.files)
  }

  const removePhoto = (idx) => {
    onPhotosChange(prev => prev.filter((_, i) => i !== idx))
    if (lightbox === idx) setLightbox(null)
  }

  const movePhoto = (from, to) => {
    onPhotosChange(prev => {
      const arr = [...prev]
      const [item] = arr.splice(from, 1)
      arr.splice(to, 0, item)
      return arr
    })
  }

  return (
    <div className="photo-uploader">
      {/* Drop zone */}
      <div
        className={'photo-drop-zone' + (dragging ? ' dragging' : '') + (converting ? ' loading' : '')}
        onDragOver={e => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => !converting && inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          style={{ display: 'none' }}
          onChange={handleInputChange}
        />
        {converting ? (
          <>
            <div className="photo-drop-spinner" />
            <p>Procesando imágenes…</p>
          </>
        ) : (
          <>
            <div className="photo-drop-icon">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <rect x="3" y="3" width="18" height="18" rx="3"/>
                <circle cx="8.5" cy="8.5" r="1.5"/>
                <polyline points="21 15 16 10 5 21"/>
              </svg>
            </div>
            <p className="photo-drop-title">
              {dragging ? 'Suelta las fotos aquí' : 'Arrastra fotos aquí o haz clic para seleccionar'}
            </p>
            <p className="photo-drop-sub">JPG, PNG, WEBP · Máximo 10 fotos · Se optimizan automáticamente</p>
            <button type="button" className="btn btn-outline photo-drop-btn">
              Seleccionar fotos
            </button>
          </>
        )}
      </div>

      {/* Preview grid */}
      {photos.length > 0 && (
        <div className="photo-preview-wrap">
          <div className="photo-preview-header">
            <span className="photo-preview-count">{photos.length} foto{photos.length !== 1 ? 's' : ''} · La primera será la foto principal</span>
            <button type="button" className="photo-clear-btn" onClick={() => onPhotosChange([])}>
              Eliminar todas
            </button>
          </div>
          <div className="photo-preview-grid">
            {photos.map((src, idx) => (
              <div key={idx} className={'photo-thumb' + (idx === 0 ? ' main' : '')}>
                <img
                  src={src}
                  alt={'Foto ' + (idx + 1)}
                  onClick={() => setLightbox(idx)}
                />
                {idx === 0 && <span className="photo-main-badge">Principal</span>}
                <div className="photo-thumb-actions">
                  {idx > 0 && (
                    <button type="button" title="Mover a principal" onClick={() => movePhoto(idx, 0)}>
                      ★
                    </button>
                  )}
                  <button type="button" title="Eliminar" onClick={() => removePhoto(idx)}>
                    ✕
                  </button>
                </div>
              </div>
            ))}
            {/* Add more button */}
            {photos.length < 10 && (
              <div className="photo-thumb photo-thumb-add" onClick={() => inputRef.current?.click()}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="12" y1="5" x2="12" y2="19"/>
                  <line x1="5" y1="12" x2="19" y2="12"/>
                </svg>
                <span>Agregar</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Lightbox */}
      {lightbox !== null && (
        <div className="photo-lightbox" onClick={() => setLightbox(null)}>
          <button className="photo-lb-close" onClick={() => setLightbox(null)}>✕</button>
          {lightbox > 0 && (
            <button className="photo-lb-nav photo-lb-prev" onClick={e => { e.stopPropagation(); setLightbox(lightbox - 1) }}>‹</button>
          )}
          <img
            src={photos[lightbox]}
            alt={'Foto ' + (lightbox + 1)}
            onClick={e => e.stopPropagation()}
          />
          {lightbox < photos.length - 1 && (
            <button className="photo-lb-nav photo-lb-next" onClick={e => { e.stopPropagation(); setLightbox(lightbox + 1) }}>›</button>
          )}
          <div className="photo-lb-counter">{lightbox + 1} / {photos.length}</div>
        </div>
      )}
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════════════
//  LISTING PHOTO GALLERY (in "Mis publicaciones")
// ════════════════════════════════════════════════════════════════════════════
function ListingGallery({ photos = [], mainImage }) {
  const [lightbox, setLightbox] = useState(null)
  const allImgs = photos.length > 0 ? photos : [mainImage].filter(Boolean)

  if (allImgs.length === 0) return null

  return (
    <div className="listing-gallery">
      <div className="listing-gallery-main" onClick={() => setLightbox(0)}>
        <img src={allImgs[0]} alt="Foto principal" />
        {allImgs.length > 1 && (
          <span className="listing-gallery-count">+{allImgs.length - 1} foto{allImgs.length > 2 ? 's' : ''}</span>
        )}
      </div>
      {allImgs.length > 1 && (
        <div className="listing-gallery-thumbs">
          {allImgs.slice(1, 5).map((src, i) => (
            <div key={i} className="listing-gallery-thumb" onClick={() => setLightbox(i + 1)}>
              <img src={src} alt={'Foto ' + (i + 2)} />
              {i === 3 && allImgs.length > 5 && (
                <div className="listing-gallery-more">+{allImgs.length - 5}</div>
              )}
            </div>
          ))}
        </div>
      )}

      {lightbox !== null && (
        <div className="photo-lightbox" onClick={() => setLightbox(null)}>
          <button className="photo-lb-close" onClick={() => setLightbox(null)}>✕</button>
          {lightbox > 0 && (
            <button className="photo-lb-nav photo-lb-prev" onClick={e => { e.stopPropagation(); setLightbox(lightbox - 1) }}>‹</button>
          )}
          <img src={allImgs[lightbox]} alt={'Foto ' + (lightbox + 1)} onClick={e => e.stopPropagation()} />
          {lightbox < allImgs.length - 1 && (
            <button className="photo-lb-nav photo-lb-next" onClick={e => { e.stopPropagation(); setLightbox(lightbox + 1) }}>›</button>
          )}
          <div className="photo-lb-counter">{lightbox + 1} / {allImgs.length}</div>
        </div>
      )}
    </div>
  )
}

function LocationPicker({ lat, lng, onChange }) {
  const mapRef = useRef(null)
  const markerRef = useRef(null)
  const mapObj = useRef(null)
  const [leafletReady, setLeafletReady] = useState(!!window.L)
  const [mapError, setMapError] = useState(false)

  useEffect(() => {
    if (window.L) { setLeafletReady(true); return }
    const checkInterval = setInterval(() => {
      if (window.L) { setLeafletReady(true); clearInterval(checkInterval) }
    }, 300)
    const timeout = setTimeout(() => { clearInterval(checkInterval); setMapError(true) }, 8000)
    return () => { clearInterval(checkInterval); clearTimeout(timeout) }
  }, [])

  useEffect(() => {
    if (!leafletReady || !mapRef.current || mapObj.current) return
    try {
      const initialLat = parseFloat(lat) || 11.2408
      const initialLng = parseFloat(lng) || -74.2110
      const map = window.L.map(mapRef.current, { scrollWheelZoom: false }).setView([initialLat, initialLng], 13)
      window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap',
        maxZoom: 19,
      }).addTo(map)
      markerRef.current = window.L.marker([initialLat, initialLng], { draggable: true }).addTo(map)
      const updatePoint = (lt, ln) => onChange({ lat: Number(lt).toFixed(6), lng: Number(ln).toFixed(6) })
      markerRef.current.on('dragend', (e) => {
        const p = e.target.getLatLng()
        updatePoint(p.lat, p.lng)
      })
      map.on('click', (e) => {
        markerRef.current.setLatLng(e.latlng)
        updatePoint(e.latlng.lat, e.latlng.lng)
      })
      mapObj.current = map
      setTimeout(() => map.invalidateSize(), 300)
    } catch { setMapError(true) }
    return () => { if (mapObj.current) { mapObj.current.remove(); mapObj.current = null } }
  }, [leafletReady, lat, lng, onChange])

  if (mapError) {
    return (
      <div className="sell-location-map" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#f5f5f5', borderRadius: 10 }}>
        <p style={{ color: '#666', fontSize: 14 }}>No se pudo cargar el mapa. Por favor ingresa las coordenadas manualmente o asegúrate de tener conexión a internet.</p>
      </div>
    )
  }

  if (!leafletReady) {
    return (
      <div className="sell-location-map" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f5f5f5', borderRadius: 10 }}>
        <span style={{ color: '#999', fontSize: 14 }}>Cargando mapa…</span>
      </div>
    )
  }

  return <div className="sell-location-map" ref={mapRef} />
}

// ════════════════════════════════════════════════════════════════════════════
//  MAIN COMPONENT
// ════════════════════════════════════════════════════════════════════════════
export default function SellPage({ setPage, user, onLogin, onGoogleLogin, onRegister, onLogout, onResetPassword, onAddListing, onDeleteListing, userListings = [] }) {
  const [authTab, setAuthTab] = useState('login')
  const [dashTab, setDashTab] = useState('form')
  const [loginToast, setLoginToast] = useState(false)

  // Login
  const [loginEmail,       setLoginEmail]       = useState('')
  const [loginPass,        setLoginPass]         = useState('')
  const [loginError,       setLoginError]        = useState('')
  const [loginResetSent,   setLoginResetSent]    = useState(false)
  const [loginSubmitting,  setLoginSubmitting]   = useState(false)

  // Register
  const [regName,  setRegName]  = useState('')
  const [regEmail, setRegEmail] = useState('')
  const [regPass,  setRegPass]  = useState('')
  const [regPass2, setRegPass2] = useState('')
  const [regError, setRegError] = useState('')
  const [regPhone, setRegPhone] = useState('')
  const [regPrefix, setRegPrefix] = useState('+57')
  const [showLoginPass,  setShowLoginPass]  = useState(false)
  const [showRegPass,    setShowRegPass]    = useState(false)
  const [showRegPass2,   setShowRegPass2]   = useState(false)
  // Document upload state
  const [documents, setDocuments] = useState([])

  // Check sessionStorage for auth tab
  useEffect(() => {
    const tab = sessionStorage.getItem('sn_auth_tab')
    if (tab === 'register') {
      setAuthTab('register')
      sessionStorage.removeItem('sn_auth_tab')
    }
  }, [])

  // Publication form
  const emptyForm = {
    negocio: 'venta', tipo: 'Apartamento', titulo: '', precio: '',
    habitaciones: '2', banos: '2', garaje: '0', estrato: '3',
    area: '', estado: 'Usado', zona: '', ciudad: 'Santa Marta', descripcion: '', lat: '11.2408', lng: '-74.2110',
    amenidades: [],
  }
  const [form, setForm]               = useState(emptyForm)
  const [photos, setPhotos]           = useState([])
  const [formSuccess, setFormSuccess] = useState(false)
  const [formError,   setFormError]   = useState('')
  const [submitting,  setSubmitting]  = useState(false)
  const successBannerRef              = useRef(null)
  const [showAuthModal, setShowAuthModal] = useState(false)
  const [authData, setAuthData] = useState(null)

  const myListings = userListings.filter(l => l.userId === user?.id)

  // Lead counts per listing — fetched async from Firestore, shown in "Mis publicaciones"
  const [leadCounts, setLeadCounts] = useState({})
  useEffect(() => {
    if (!myListings.length) return
    prefetchLeadCounts(myListings.map(l => l.id)).then(setLeadCounts)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myListings.length, user?.id])

  // Scroll to success banner when form is submitted successfully
  useEffect(() => {
    if (formSuccess) successBannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [formSuccess])

  // ── Google Login ───────────────────────────────────────────────────────────
  const [googleLoading, setGoogleLoading] = useState(false)
  const [googleError,   setGoogleError]   = useState('')

  const handleGoogleLogin = async () => {
    setGoogleLoading(true)
    setGoogleError('')
    try {
      const result = await onGoogleLogin?.()
      if (result?.error) setGoogleError(result.error)
      // Si success, onAuthStateChanged actualizará `user` automáticamente
    } catch {
      setGoogleError('No se pudo conectar con Google. Intenta de nuevo.')
    } finally {
      setGoogleLoading(false)
    }
  }

  // ── Auth handlers ──────────────────────────────────────────────────────────
  const handleLogin = async (e) => {
    e.preventDefault()
    if (loginSubmitting) return
    setLoginError('')
    setLoginResetSent(false)
    setLoginSubmitting(true)
    try {
      const result = await onLogin({ email: loginEmail, password: loginPass })
      if (result?.error) {
        setLoginError(result.error)
        if (result?.resetSent) setLoginResetSent(true)
      } else {
        // Success — show welcome toast (fires after onAuthStateChanged updates user)
        setLoginToast(true)
        setTimeout(() => setLoginToast(false), 4000)
      }
    } catch (err) {
      setLoginError('Error inesperado al iniciar sesión. Intenta de nuevo.')
      console.error('[SellPage] handleLogin error:', err)
    } finally {
      setLoginSubmitting(false)
    }
  }

  const handleForgotPassword = async () => {
    if (!loginEmail) { setLoginError('Ingresa tu correo primero.'); return }
    setLoginError('')
    setLoginResetSent(false)
    const result = await onResetPassword(loginEmail)
    if (result?.success) {
      setLoginResetSent(true)
      setLoginError('✅ Enlace de recuperación enviado a ' + loginEmail + '. Revisa tu bandeja de Gmail.')
    } else {
      setLoginError(result?.error || 'No se pudo enviar el enlace.')
    }
  }

  const handleRegister = async (e) => {
    e.preventDefault()
    setRegError('')
    if (!regName.trim()) { setRegError('El nombre es obligatorio.'); return }
    if (!regPhone.trim()) { setRegError('El teléfono es obligatorio.'); return }
    if (regPass !== regPass2) { setRegError('Las contraseñas no coinciden.'); return }
    if (regPass.length < 6) { setRegError('La contraseña debe tener mínimo 6 caracteres.'); return }
    const result = await onRegister({ name: regName, email: regEmail, password: regPass, phone: regPrefix + ' ' + regPhone })
    if (result?.error) setRegError(result.error)
  }

  // ── Form handler ───────────────────────────────────────────────────────────
  const set = (field) => (e) => setForm(f => ({ ...f, [field]: e.target.value }))

  const toggleAmenidad = (key) => setForm(f => ({
    ...f,
    amenidades: f.amenidades.includes(key)
      ? f.amenidades.filter(k => k !== key)
      : [...f.amenidades, key],
  }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting) return
    setFormError('')
    if (!form.titulo.trim()) { setFormError('El título del inmueble es obligatorio.'); return }
    if (!form.precio) { setFormError('El precio es obligatorio.'); return }
    if (!form.zona.trim())   { setFormError('El barrio o zona es obligatorio.'); return }
    setSubmitting(true)

    const specs = []
    if (parseInt(form.habitaciones) > 0) specs.push({ value: form.habitaciones, label: parseInt(form.habitaciones) === 1 ? 'alcoba' : 'alcobas' })
    if (parseInt(form.garaje) > 0)       specs.push({ value: form.garaje,       label: parseInt(form.garaje) === 1 ? 'garaje' : 'garajes' })
    if (parseInt(form.banos) > 0)        specs.push({ value: form.banos,        label: parseInt(form.banos) === 1 ? 'baño' : 'baños' })
    if (form.area)                        specs.push({ value: form.area,         label: 'm²' })
    if (form.estrato !== 'Sin estrato')   specs.push({ value: 'Estrato ' + form.estrato, label: '' })

    const mainImage = photos.length > 0 ? photos[0] : randomImg()

    const listing = {
      ...form,
      userId:   user.id,
      userName: user.name || user.email?.split('@')[0] || '',
      image:    mainImage,
      photos:   photos,
      price:    formatCOP(form.precio),
      currency: form.negocio === 'arriendo' ? 'COP / mes' : 'COP',
      tag:      form.negocio === 'arriendo' ? 'Arriendo' : 'En venta',
      tagClass: form.negocio === 'arriendo' ? 'rent' : '',
      title:    form.titulo,
      zone:     form.zona + ', ' + form.ciudad,
      lat:      form.lat,
      lng:      form.lng,
      type:     form.tipo,
      specs,
      // Campos estructurados para filtros
      habitaciones: parseInt(form.habitaciones) || 0,
      banos:        parseInt(form.banos) || 0,
      garajes:      parseInt(form.garaje) || 0,
      area:         parseFloat(form.area) || 0,
      estrato:      form.estrato !== 'Sin estrato' ? form.estrato : '',
      amenidades:   form.amenidades || [],
      descripcionPlana: form.descripcion || '',
      doc_autorizacion: authData,
      documentos_adjuntos: documents,
    }

    try {
      await onAddListing(listing)
      triggerNotification('listing', { ...listing, title: listing.titulo })
      setFormSuccess(true)
      setForm(emptyForm)
      setPhotos([])
      setAuthData(null)
      setDocuments([])
      setTimeout(() => setFormSuccess(false), 5000)
    } catch (err) {
      console.error('[SellPage] Error al publicar inmueble:', err)
      const raw = String(err?.message || '')
      const msg = err?.code === 'permission-denied'
        ? 'No tienes permisos para publicar. Inicia sesión de nuevo e inténtalo otra vez.'
        : raw.includes('Cloudinary')
          ? 'No se pudieron subir las fotos. Revisa la configuración de Cloudinary e intenta de nuevo.'
          : 'Error al publicar el inmueble. Intenta de nuevo.'
      setFormError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  // ── Aliados: importar desde Wasi ───────────────────────────────────────────
  const [wasiUrl,       setWasiUrl]       = useState('')
  const [wasiPreview,   setWasiPreview]   = useState(null)
  const [wasiError,     setWasiError]     = useState('')
  const [wasiManual,    setWasiManual]    = useState({})
  const [wasiSuccess,   setWasiSuccess]   = useState(false)
  const [wasiBusy,      setWasiBusy]      = useState(false)

  // Extrae tipo, operación y zona aproximada del slug de la URL de Wasi
  const parseWasiSlug = (url) => {
    const slug = url.split('/').filter(Boolean).slice(-2, -1)[0] || ''
    const parts = slug.toLowerCase().split('-')
    const TYPE_MAP = {
      apartamento: 'Apartamento', apartaestudio: 'Apartaestudio', loft: 'Apartaestudio',
      casa: 'Casa', local: 'Local', lote: 'Lote', finca: 'Finca',
      penthouse: 'Penthouse', cabaña: 'Cabaña', bodega: 'Bodega', oficina: 'Local',
    }
    const skipWords = new Set(['en', 'de', 'la', 'el', 'los', 'las', 'del', 'venta', 'arriendo', 'alquiler', 'colombia'])
    const typeWord  = parts.find(w => TYPE_MAP[w])
    const tipo      = TYPE_MAP[typeWord] || 'Apartamento'
    const negocio   = parts.includes('arriendo') || parts.includes('alquiler') ? 'arriendo' : 'venta'
    const zoneWords = parts.filter(w => w && w !== typeWord && !skipWords.has(w))
    const zona      = zoneWords.map(w => w[0].toUpperCase() + w.slice(1)).join(' ') || ''
    return { tipo, negocio, zona }
  }

  // Extrae HTML de la página pública de Wasi usando proxies CORS en cascada.
  // Funciona para CUALQUIER inmueble (cualquier empresa, no solo Sobrenatural).
  const fetchWasiFromPage = async (pageUrl) => {
    const PROXIES = [
      (u) => `https://api.allorigins.win/get?url=${encodeURIComponent(u)}`,
      (u) => `https://corsproxy.io/?${encodeURIComponent(u)}`,
    ]
    for (const makeProxy of PROXIES) {
      try {
        const res = await fetch(makeProxy(pageUrl), { signal: AbortSignal.timeout(10000) })
        if (!res.ok) continue
        const text = await res.text()

        // allorigins envuelve en JSON {contents: "...html..."}
        let html = text
        try { const w = JSON.parse(text); if (w.contents) html = w.contents } catch {}
        if (html.length < 500) continue

        // Meta tag helper
        const getMeta = (prop) => {
          const m = html.match(new RegExp(`<meta[^>]*(?:property|name)=["']${prop}["'][^>]*content=["']([^"']*)["']`, 'i'))
                 || html.match(new RegExp(`<meta[^>]*content=["']([^"']*)["'][^>]*(?:property|name)=["']${prop}["']`, 'i'))
          return m ? m[1].trim() : ''
        }

        // JSON-LD (datos estructurados — contiene precio, descripción, imágenes)
        let ldData = null
        const ldMatches = [...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)]
        for (const m of ldMatches) {
          try { const d = JSON.parse(m[1]); if (d.name || d.description || d['@type']) { ldData = d; break } } catch {}
        }

        const title       = getMeta('og:title') || ldData?.name || ''
        const description = getMeta('og:description') || ldData?.description || ''
        const mainOgImage = getMeta('og:image') || ''
        const priceStr    = ldData?.offers?.price || ldData?.price || ''

        // Extraer TODAS las URLs de imágenes del CDN de Wasi en el HTML
        const photoSet = new Set()
        if (mainOgImage) photoSet.add(mainOgImage)
        for (const m of html.matchAll(/https:\/\/images\.wasi\.co\/inmuebles\/[^\s"'<>]+\.(?:jpe?g|png|webp)/gi)) {
          photoSet.add(m[0])
        }
        const photos = [...photoSet]

        if (title || photos.length > 0) {
          return { title, description, photos, priceStr, ldData }
        }
      } catch { /* siguiente proxy */ }
    }
    return null
  }

  // API de Wasi via proxy PHP en Hostinger (server-side, sin CORS ni WAF).
  // Devuelve el objeto de propiedad normalizado, o null si falla.
  const fetchWasiApi = async (code) => {
    try {
      const res = await fetch('https://gruposobrenaturalinmobiliaria.com/inmueble.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ v: String(code) }),
        signal: AbortSignal.timeout(12000),
      })
      if (!res.ok) return null
      const json = await res.json()
      if (!json.d) return null
      const data = JSON.parse(atob(json.d))
      const prop = data['0']
      if (!prop || !prop.id_property) return null
      // Normalizar price → sale_price o rent_price según operación
      prop.price = prop.sale_price || prop.rent_price || 0
      return prop
    } catch {
      return null
    }
  }

  const handleWasiSearch = async () => {
    setWasiError('')
    setWasiPreview(null)
    setWasiSuccess(false)

    let cleanUrl = wasiUrl.trim()
    if (!/wasi\.co/i.test(cleanUrl)) {
      setWasiError('El enlace debe ser de wasi.co (ej: https://info.wasi.co/inmuebles/CODIGO)')
      return
    }

    const match = cleanUrl.match(/\/(\d{5,})/)
    const code  = match ? match[1] : null
    const slugData = parseWasiSlug(cleanUrl)

    // 1. Buscar en caché local (wasiListings.js — inmuebles de Sobrenatural)
    if (code) {
      const found = wasiListings.find(l => String(l.codigo) === code)
      if (found) {
        setWasiPreview(found)
        setWasiManual({
          titulo:  found.title || found.titulo || '',
          precio:  String(found.priceValue || found.price || '').replace(/\D/g, ''),
          zona:    found.zone || found.zona || '',
          tipo:    found.type || found.tipo || 'Apartamento',
          negocio: found.operation || found.negocio || 'venta',
          wasiUrl: cleanUrl,
          wasiCode: code,
        })
        return
      }
    }

    // 2. No está en caché → API de Wasi (devuelve TODAS las fotos y specs)
    if (code) {
      setWasiBusy(true)

      const buildPreviewFromApi = (prop) => {
        const photos = []
        const pushPhoto = (u) => { if (u && typeof u === 'string' && !photos.includes(u)) photos.push(u) }
        if (prop.main_image) pushPhoto(prop.main_image.url_original || prop.main_image.url_big || prop.main_image.url)
        if (prop.galleries) {
          const groups = Array.isArray(prop.galleries) ? prop.galleries : Object.values(prop.galleries)
          for (const group of groups) {
            if (!group || typeof group !== 'object') continue
            for (const img of Object.values(group)) {
              if (img && typeof img === 'object') pushPhoto(img.url_original || img.url_big || img.url)
            }
          }
        }
        const rawDesc   = prop.observations || prop.description || ''
        const descPlana = rawDesc.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
        const tipo      = prop.type?.name  || prop.type  || slugData.tipo
        const negocio   = (prop.operation  || slugData.negocio).toLowerCase()
        const zona      = prop.zone?.name  || prop.location?.name || slugData.zona
        // Specs para PropertyDetail
        const specs = []
        const hab = parseInt(prop.rooms || prop.bedrooms || 0)
        const ban = parseInt(prop.bathrooms || 0)
        const gar = parseInt(prop.garages || prop.parking || 0)
        const are = parseFloat(prop.area || prop.built_area || 0)
        if (hab > 0) specs.push({ value: String(hab), label: hab === 1 ? 'alcoba' : 'alcobas' })
        if (gar > 0) specs.push({ value: String(gar), label: gar === 1 ? 'garaje' : 'garajes' })
        if (ban > 0) specs.push({ value: String(ban), label: ban === 1 ? 'baño' : 'baños' })
        if (are > 0) specs.push({ value: String(are), label: 'm²' })
        return {
          codigo: code, photos, image: photos[0] || '',
          title: prop.title || prop.name || '',
          type: tipo, operation: negocio,
          price:      prop.price ? `$${Number(prop.price).toLocaleString('es-CO')}` : '',
          priceValue: Number(prop.price) || 0,
          zone: zona, specs,
          descripcion: rawDesc, descripcionPlana: descPlana,
          habitaciones: hab, banos: ban, garajes: gar, area: are,
          estrato: prop.stratum || '',
        }
      }

      // Intento 1: API de Wasi (cualquier inmueble público)
      const prop = await fetchWasiApi(code)
      if (prop) {
        setWasiBusy(false)
        const preview = buildPreviewFromApi(prop)
        setWasiPreview(preview)
        setWasiManual({
          titulo: preview.title, precio: String(prop.price || '').replace(/\D/g, ''),
          zona: preview.zone, tipo: preview.type, negocio: preview.operation,
          wasiUrl: cleanUrl, wasiCode: code,
        })
        return
      }

      // Intento 2: scraping de la página pública (fallback — solo og:image + título)
      const pageData = await fetchWasiFromPage(cleanUrl)
      setWasiBusy(false)
      if (pageData && (pageData.title || pageData.photos.length > 0)) {
        const descPlana = (pageData.description || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
        const preview = {
          codigo: code, photos: pageData.photos, image: pageData.photos[0] || '',
          title: pageData.title, type: slugData.tipo, operation: slugData.negocio,
          price:      pageData.priceStr ? `$${Number(pageData.priceStr).toLocaleString('es-CO')}` : '',
          priceValue: Number(pageData.priceStr) || 0,
          zone: slugData.zona, specs: [],
          descripcion: pageData.description || '', descripcionPlana: descPlana,
          habitaciones: 0, banos: 0, garajes: 0, area: 0, estrato: '',
        }
        setWasiPreview(preview)
        setWasiManual({
          titulo: preview.title, precio: String(pageData.priceStr || '').replace(/\D/g, ''),
          zona: preview.zone, tipo: preview.type, negocio: preview.operation,
          wasiUrl: cleanUrl, wasiCode: code,
        })
        return
      }

      setWasiBusy(false)
    }

    // 3. Fallback: formulario manual pre-llenado con datos del slug
    setWasiManual({
      titulo: '', precio: '',
      zona:    slugData.zona,
      tipo:    slugData.tipo,
      negocio: slugData.negocio,
      wasiUrl: cleanUrl,
      wasiCode: code || '',
    })
    setWasiPreview({ _manual: true, wasiUrl: cleanUrl })
  }

  const handleWasiImport = async () => {
    if (!wasiManual.titulo?.trim() || !wasiManual.zona?.trim()) {
      setWasiError('El título y la zona son obligatorios.')
      return
    }
    const src = wasiPreview && !wasiPreview._manual ? wasiPreview : null
    const descPlana = src?.descripcionPlana || (src?.descripcion || '').replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/gi, ' ').trim()
    const habitaciones = parseInt(src?.habitaciones || src?.specs?.[0]?.value || 0) || 0
    const banos        = parseInt(src?.banos || src?.specs?.find(s => /baño/i.test(s.label))?.value || 0) || 0
    const garajes      = parseInt(src?.garajes || 0) || 0
    const area         = parseFloat(src?.area || src?.specs?.find(s => s.label === 'm²')?.value || 0) || 0
    const listing = {
      ...wasiPreview,
      titulo:       wasiManual.titulo || wasiPreview?.title || wasiPreview?.titulo,
      descripcion:  src?.descripcion || src?.description || '',
      descripcionPlana: descPlana,
      negocio:      wasiManual.negocio || src?.operation || 'venta',
      tipo:         wasiManual.tipo || src?.type || 'Apartamento',
      precio:       wasiManual.precio || src?.price || '',
      // Campos estructurados para filtros
      habitaciones,
      banos,
      garajes,
      area,
      estrato:      src?.estrato || '',
      amenidades:   src?.amenidades || [],
      photos:       src?.photos || (src?.image ? [src.image] : []),
      zona:         wasiManual.zona || src?.zone || '',
      codigo:       src?.codigo || '',
      ciudad:       'Santa Marta',
      userId:       user.id,
      userName:     user.name || user.email?.split('@')[0] || '',
      wasiUrl:      wasiManual.wasiUrl,
      wasiCode:     wasiManual.wasiCode,
      isAliado:     true,
      image:        src?.image   || randomImg(),
      specs:        src?.specs   || [],
      price:        formatCOP(wasiManual.precio || src?.price || ''),
      currency:     wasiManual.negocio === 'arriendo' ? 'COP / mes' : 'COP',
      tag:          wasiManual.negocio === 'arriendo' ? 'Arriendo' : 'En venta',
      tagClass:     wasiManual.negocio === 'arriendo' ? 'rent' : '',
      title:        wasiManual.titulo,
      zone:         wasiManual.zona,
    }
    try {
      await onAddListing(listing)
      triggerNotification('aliado', listing)
      setWasiSuccess(true)
      setWasiUrl('')
      setWasiPreview(null)
      setWasiManual({})
      setTimeout(() => setWasiSuccess(false), 6000)
    } catch (err) {
      console.error('[SellPage] Error al importar inmueble Wasi:', err)
      setWasiError('Error al importar el inmueble. Por favor intenta de nuevo.')
    }
  }

  // ════════════════════════════════════════════════════════════════════════════
  //  NOT LOGGED IN
  // ════════════════════════════════════════════════════════════════════════════
  if (!user) {
    return (
      <div className="sell-auth-page">
        <PortalShowcase />

        <div className="sell-auth-hero">
          <div className="container sell-auth-layout">

            {/* ── Columna izquierda: beneficios ── */}
            <div className="sell-auth-left">

              <span className="sell-auth-badge">Publica gratis</span>
              <h1>Vende o arrienda tu inmueble con Grupo Sobrenatural</h1>
              <p>Llega a miles de compradores e interesados en Santa Marta y el Caribe colombiano.</p>
              <ul className="sell-benefits">
                <li><span className="sell-benefit-icon">✓</span> Publicación revisada y aprobada por nuestro equipo</li>
                <li><span className="sell-benefit-icon">✓</span> Tu propiedad aparece en Comprar o Arrendar</li>
                <li><span className="sell-benefit-icon">✓</span> Sube hasta 10 fotos de tu inmueble</li>
                <li><span className="sell-benefit-icon">✓</span> Asesoría de nuestro equipo sin costo</li>
              </ul>
              <div className="sell-auth-contact">
                <span>¿Prefieres hablar con un asesor?</span>
                <a href="https://wa.me/573004994252" target="_blank" rel="noreferrer" className="sell-wa-btn">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M20.5 3.5A11 11 0 0 0 3.4 17l-1.4 5 5.2-1.4a11 11 0 0 0 16.3-9.5c0-2.9-1.2-5.7-3-7.6zm-8.6 16.9a9.1 9.1 0 0 1-4.6-1.3l-.3-.2-3.1.8.8-3-.2-.3a9.1 9.1 0 1 1 7.4 4zm5-6.8c-.3-.1-1.6-.8-1.9-.9s-.4-.1-.6.1-.7.9-.9 1.1-.3.2-.6.1a7.4 7.4 0 0 1-2.2-1.3 8.2 8.2 0 0 1-1.5-1.9c-.2-.3 0-.4.1-.6l.4-.4c.1-.1.2-.3.3-.4s0-.3 0-.5-.6-1.6-.8-2.1-.5-.5-.6-.5H8c-.2 0-.5.1-.8.4a2.9 2.9 0 0 0-.9 2.1 5 5 0 0 0 1 2.7 11.2 11.2 0 0 0 4.3 3.8c.6.3 1.1.5 1.5.6a3.6 3.6 0 0 0 1.6.1 2.7 2.7 0 0 0 1.7-1.2 2.1 2.1 0 0 0 .2-1.2c-.1-.2-.3-.3-.6-.4z"/></svg>
                  WhatsApp
                </a>
              </div>
            </div>

            {/* ── Columna derecha: formulario login/registro ── */}
            <div className="sell-auth-card">
              <div className="sell-auth-tabs">
                <button className={'sell-auth-tab' + (authTab === 'login' ? ' active' : '')} onClick={() => setAuthTab('login')}>Ingresar</button>
                <button className={'sell-auth-tab' + (authTab === 'register' ? ' active' : '')} onClick={() => setAuthTab('register')}>Registrarse</button>
              </div>

              {authTab === 'login' ? (
                <form onSubmit={handleLogin} className="sell-auth-form">
                  <div className="sell-field">
                    <label>Correo electrónico</label>
                    <input type="email" required autoComplete="email" value={loginEmail} onChange={e => setLoginEmail(e.target.value)} placeholder="tu@correo.com" />
                  </div>
                  <div className="sell-field">
                    <label>Contraseña</label>
                    <div className="pass-input-wrap">
                      <input type={showLoginPass ? 'text' : 'password'} required autoComplete="current-password" value={loginPass} onChange={e => setLoginPass(e.target.value)} placeholder="••••••••" />
                      <button type="button" className="pass-toggle-btn" onClick={() => setShowLoginPass(v => !v)} aria-label={showLoginPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
                        {showLoginPass ? (
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                        ) : (
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                        )}
                      </button>
                    </div>
                  </div>
                  {loginError && (
                    <p className={loginResetSent ? 'sell-success-msg' : 'sell-error-msg'}>{loginError}</p>
                  )}
                  <button type="submit" className="btn btn-primary sell-full-btn" disabled={loginSubmitting} aria-busy={loginSubmitting}>
                    {loginSubmitting ? (
                      <><span className="sell-btn-spinner" /> Iniciando sesión…</>
                    ) : 'Ingresar'}
                  </button>
                  <p style={{ textAlign: 'center', marginTop: 8 }}>
                    <button type="button" className="sell-forgot-btn" onClick={handleForgotPassword}>
                      ¿Olvidaste tu contraseña?
                    </button>
                  </p>

                  {/* Divider */}
                  <div className="sell-auth-divider"><span>o</span></div>

                  {/* Google Login */}
                  <button
                    type="button"
                    className="sell-google-btn"
                    onClick={handleGoogleLogin}
                    disabled={googleLoading}
                  >
                    {googleLoading ? (
                      <span className="sell-btn-spinner" />
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 48 48">
                        <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.2l6.8-6.8C35.8 2.4 30.2 0 24 0 14.8 0 6.9 5.4 3 13.3l7.9 6.1C12.8 13 18 9.5 24 9.5z"/>
                        <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4 6.9-10 6.9-17z" />
                        <path fill="#FBBC05" d="M10.9 28.6A14.8 14.8 0 0 1 9.5 24c0-1.6.3-3.2.8-4.6L2.4 13.3A24 24 0 0 0 0 24c0 3.9.9 7.5 2.4 10.7l8.5-6.1z"/>
                        <path fill="#34A853" d="M24 48c6.2 0 11.4-2 15.2-5.5l-7.5-5.8c-2 1.4-4.6 2.3-7.7 2.3-6 0-11-4-12.8-9.4l-8 6.1C6.9 42.6 14.8 48 24 48z"/>
                      </svg>
                    )}
                    Continuar con Google
                  </button>
                  {googleError && <p className="sell-error-msg" style={{textAlign:'center',marginTop:6}}>{googleError}</p>}

                  <p className="sell-auth-switch">¿No tienes cuenta? <button type="button" onClick={() => setAuthTab('register')}>Regístrate gratis</button></p>
                </form>
              ) : (
                <form onSubmit={handleRegister} className="sell-auth-form">
                  <div className="sell-field">
                    <label>Nombre completo</label>
                    <input type="text" required autoComplete="name" value={regName} onChange={e => setRegName(e.target.value)} placeholder="Tu nombre completo" />
                  </div>
                  <div className="sell-field">
                    <label>Correo electrónico</label>
                    <input type="email" required autoComplete="email" value={regEmail} onChange={e => setRegEmail(e.target.value)} placeholder="tu@correo.com" />
                  </div>
                  <div className="auth-phone-row">
                    <select className="auth-phone-prefix" value={regPrefix} onChange={e => setRegPrefix(e.target.value)}>
                      <option value="+57">🇨🇴 +57</option>
                      <option value="+1">🇺🇸 +1</option>
                      <option value="+34">🇪🇸 +34</option>
                      <option value="+52">🇲🇽 +52</option>
                      <option value="+54">🇦🇷 +54</option>
                      <option value="+56">🇨🇱 +56</option>
                    </select>
                    <input
                      className="auth-input"
                      type="tel"
                      placeholder="Teléfono *"
                      value={regPhone}
                      onChange={e => setRegPhone(e.target.value)}
                    />
                  </div>
                  <div className="sell-field">
                    <label>Contraseña</label>
                    <div className="pass-input-wrap">
                      <input type={showRegPass ? 'text' : 'password'} required autoComplete="new-password" value={regPass} onChange={e => setRegPass(e.target.value)} placeholder="Mínimo 6 caracteres" />
                      <button type="button" className="pass-toggle-btn" onClick={() => setShowRegPass(v => !v)} aria-label={showRegPass ? 'Ocultar' : 'Mostrar'}>
                        {showRegPass ? (
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                        ) : (
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                        )}
                      </button>
                    </div>
                  </div>
                  <div className="sell-field">
                    <label>Confirmar contraseña</label>
                    <div className="pass-input-wrap">
                      <input type={showRegPass2 ? 'text' : 'password'} required autoComplete="new-password" value={regPass2} onChange={e => setRegPass2(e.target.value)} placeholder="Repite la contraseña" />
                      <button type="button" className="pass-toggle-btn" onClick={() => setShowRegPass2(v => !v)} aria-label={showRegPass2 ? 'Ocultar' : 'Mostrar'}>
                        {showRegPass2 ? (
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                        ) : (
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                        )}
                      </button>
                    </div>
                  </div>
                  {regError && <p className="sell-error-msg">{regError}</p>}
                  <button type="submit" className="btn btn-primary sell-full-btn">Crear cuenta gratis</button>

                  {/* Divider */}
                  <div className="sell-auth-divider"><span>o</span></div>

                  {/* Google Register */}
                  <button
                    type="button"
                    className="sell-google-btn"
                    onClick={handleGoogleLogin}
                    disabled={googleLoading}
                  >
                    {googleLoading ? (
                      <span className="sell-btn-spinner" />
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 48 48">
                        <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.2l6.8-6.8C35.8 2.4 30.2 0 24 0 14.8 0 6.9 5.4 3 13.3l7.9 6.1C12.8 13 18 9.5 24 9.5z"/>
                        <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4 6.9-10 6.9-17z" />
                        <path fill="#FBBC05" d="M10.9 28.6A14.8 14.8 0 0 1 9.5 24c0-1.6.3-3.2.8-4.6L2.4 13.3A24 24 0 0 0 0 24c0 3.9.9 7.5 2.4 10.7l8.5-6.1z"/>
                        <path fill="#34A853" d="M24 48c6.2 0 11.4-2 15.2-5.5l-7.5-5.8c-2 1.4-4.6 2.3-7.7 2.3-6 0-11-4-12.8-9.4l-8 6.1C6.9 42.6 14.8 48 24 48z"/>
                      </svg>
                    )}
                    Continuar con Google
                  </button>
                  {googleError && <p className="sell-error-msg" style={{textAlign:'center',marginTop:6}}>{googleError}</p>}

                  <p className="sell-auth-switch">¿Ya tienes cuenta? <button type="button" onClick={() => setAuthTab('login')}>Inicia sesión</button></p>
                </form>
              )}
            </div>

          </div>
        </div>
      </div>
    )
  }

  // ════════════════════════════════════════════════════════════════════════════
  //  LOGGED IN — Dashboard
  // ════════════════════════════════════════════════════════════════════════════
  return (
    <div className="sell-dashboard">

      {/* ── Login success toast ── */}
      {loginToast && (
        <div className="sn-toast sn-toast--success" role="status">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
            <polyline points="22 4 12 14.01 9 11.01"/>
          </svg>
          ¡Bienvenido, {(user.name || user.email?.split('@')[0] || 'Usuario').split(' ')[0]}! Sesión iniciada correctamente.
        </div>
      )}

      <div className="sell-dashboard-head">
        <div className="container">
          <div className="sell-dashboard-top">
            <div>
              <h1 className="sell-welcome">Hola, {(user.name || user.email?.split('@')[0] || 'Administrador').split(' ')[0]} 👋</h1>
              <p className="sell-welcome-sub">Administra tus propiedades en Grupo Sobrenatural</p>
            </div>
            <button className="btn btn-outline" onClick={onLogout}>Cerrar sesión</button>
          </div>
          <div className="sell-dash-tabs">
            <button className={'sell-dash-tab' + (dashTab === 'form' ? ' active' : '')} onClick={() => setDashTab('form')}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Publicar inmueble
            </button>
            {(user?.rol === 'aliado' || user?.email === 'inmobiliariasobrenatural@gmail.com') && (
              <button className={'sell-dash-tab' + (dashTab === 'aliados' ? ' active' : '')} onClick={() => setDashTab('aliados')}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                Importar de Wasi
              </button>
            )}
            <button className={'sell-dash-tab' + (dashTab === 'my' ? ' active' : '')} onClick={() => setDashTab('my')}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>
              Mis publicaciones
              {myListings.length > 0 && <span className="sell-dash-count">{myListings.length}</span>}
            </button>
          </div>
        </div>
      </div>

      <div className="sell-dashboard-body">
        <div className="container">

          {/* ── TAB: Publicar ── */}
          {dashTab === 'form' && (
            <div className="sell-form-wrap">
              <div className="sell-form-header">
                <h2>Datos del inmueble</h2>
                <p>Completa el formulario y tu propiedad quedará pendiente de aprobación por el administrador.</p>
              </div>

              {formSuccess && (
                <div className="sell-success-banner" ref={successBannerRef}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                  ¡Inmueble publicado con éxito! Quedará visible cuando el administrador lo apruebe.
                </div>
              )}
              {formError && <div className="sell-error-banner">{formError}</div>}

              <form onSubmit={handleSubmit} className="sell-form">

                {/* Tipo de negocio */}
                <div className="sell-section">
                  <h3 className="sell-section-title">Tipo de operación</h3>
                  <div className="sell-radio-row">
                    <label className={'sell-radio-card' + (form.negocio === 'venta' ? ' active' : '')}>
                      <input type="radio" name="negocio" value="venta" checked={form.negocio === 'venta'} onChange={set('negocio')} />
                      <span className="sell-radio-icon">🏷️</span>
                      <span className="sell-radio-label">Vender</span>
                      <span className="sell-radio-desc">Aparece en «Comprar»</span>
                    </label>
                    <label className={'sell-radio-card' + (form.negocio === 'arriendo' ? ' active' : '')}>
                      <input type="radio" name="negocio" value="arriendo" checked={form.negocio === 'arriendo'} onChange={set('negocio')} />
                      <span className="sell-radio-icon">🔑</span>
                      <span className="sell-radio-label">Arrendar</span>
                      <span className="sell-radio-desc">Aparece en «Arrendar»</span>
                    </label>
                  </div>
                </div>

                {/* Info general */}
                <div className="sell-section">
                  <h3 className="sell-section-title">Información general</h3>
                  <div className="sell-grid-2">
                    <div className="sell-field">
                      <label>Tipo de inmueble *</label>
                      <select value={form.tipo} onChange={set('tipo')}>
                        {PROPERTY_TYPES.map(t => <option key={t}>{t}</option>)}
                      </select>
                    </div>
                    <div className="sell-field">
                      <label>Estado del inmueble</label>
                      <select value={form.estado} onChange={set('estado')}>
                        {ESTADOS.map(e => <option key={e}>{e}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="sell-field sell-field-full">
                    <label>Título del inmueble *</label>
                    <input type="text" value={form.titulo} onChange={set('titulo')} required
                      placeholder="Ej. Apartamento con vista al mar en El Rodadero, 3 hab." />
                  </div>
                </div>

                {/* Precio y área */}
                <div className="sell-section">
                  <h3 className="sell-section-title">Precio y área</h3>
                  <div className="sell-grid-2">
                    <div className="sell-field">
                      <label>Precio {form.negocio === 'arriendo' ? 'mensual' : 'de venta'} (COP) *</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={form.precio
                          ? '$' + Number(String(form.precio).replace(/\D/g, '')).toLocaleString('es-CO')
                          : ''}
                        onChange={e => {
                          const raw = e.target.value.replace(/\D/g, '')
                          setForm(f => ({ ...f, precio: raw }))
                        }}
                        placeholder="Ej. $350.000.000"
                      />
                    </div>
                    <div className="sell-field">
                      <label>Área total (m²)</label>
                      <input type="number" min="0" value={form.area} onChange={set('area')} placeholder="Ej. 90" />
                    </div>
                  </div>
                </div>

                {/* Características */}
                <div className="sell-section">
                  <h3 className="sell-section-title">Características</h3>
                  <div className="sell-grid-4">
                    <div className="sell-field">
                      <label>Habitaciones</label>
                      <select value={form.habitaciones} onChange={set('habitaciones')}>
                        {['0','1','2','3','4','5','6+'].map(v => <option key={v}>{v}</option>)}
                      </select>
                    </div>
                    <div className="sell-field">
                      <label>Baños</label>
                      <select value={form.banos} onChange={set('banos')}>
                        {['0','1','2','3','4','5+'].map(v => <option key={v}>{v}</option>)}
                      </select>
                    </div>
                    <div className="sell-field">
                      <label>Garajes</label>
                      <select value={form.garaje} onChange={set('garaje')}>
                        {['0','1','2','3'].map(v => <option key={v}>{v}</option>)}
                      </select>
                    </div>
                    <div className="sell-field">
                      <label>Estrato</label>
                      <select value={form.estrato} onChange={set('estrato')}>
                        {ESTRATOS.map(v => <option key={v}>{v}</option>)}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Amenidades / Características */}
                <div className="sell-section">
                  <h3 className="sell-section-title">Amenidades y características</h3>
                  <p className="sell-amen-hint">Marca todo lo que tiene tu inmueble o el conjunto/edificio</p>
                  {['Áreas comunes', 'Edificio', 'Unidad'].map(group => (
                    <div key={group} className="sell-amen-group">
                      <span className="sell-amen-group-label">{group}</span>
                      <div className="sell-amen-grid">
                        {AMENITIES_LIST.filter(a => a.group === group).map(a => (
                          <label key={a.key} className={'sell-amen-item' + (form.amenidades.includes(a.key) ? ' selected' : '')}>
                            <input
                              type="checkbox"
                              checked={form.amenidades.includes(a.key)}
                              onChange={() => toggleAmenidad(a.key)}
                            />
                            {a.label}
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Ubicación */}
                <div className="sell-section">
                  <h3 className="sell-section-title">Ubicación</h3>
                  <div className="sell-grid-2">
                    <div className="sell-field">
                      <label>Barrio / Zona *</label>
                      <input type="text" value={form.zona} onChange={set('zona')}
                        placeholder="Ej. El Rodadero, Bello Horizonte, Centro..." />
                    </div>
                    <div className="sell-field">
                      <label>Ciudad</label>
                      <input type="text" value={form.ciudad} onChange={set('ciudad')} />
                    </div>
                  </div>
                  <div className="sell-grid-2">
                    <div className="sell-field">
                      <label>Latitud</label>
                      <input type="text" value={form.lat} onChange={set('lat')} />
                    </div>
                    <div className="sell-field">
                      <label>Longitud</label>
                      <input type="text" value={form.lng} onChange={set('lng')} />
                    </div>
                  </div>
                  <p className="sell-map-hint">Haz clic en el mapa para marcar la ubicación aproximada del inmueble.</p>
                  <LocationPicker
                    lat={form.lat}
                    lng={form.lng}
                    onChange={({ lat, lng }) => setForm(f => ({ ...f, lat, lng }))}
                  />
                </div>

                {/* ── FOTOS ── */}
                <div className="sell-section">
                  <h3 className="sell-section-title">Fotos del inmueble</h3>
                  <PhotoUploader photos={photos} onPhotosChange={setPhotos} />
                </div>

                {/* Descripción */}
                <div className="sell-section">
                  <h3 className="sell-section-title">Descripción</h3>
                  <div className="sell-field sell-field-full">
                    <textarea rows={5} value={form.descripcion} onChange={set('descripcion')}
                      placeholder="Describe las características, ubicación, accesos, estado, puntos destacados..." />
                  </div>
                </div>

                {/* Autorización */}
                {!authData ? (
                  <div className="auth-required-banner">
                    <span className="auth-required-icon">📋</span>
                    <div>
                      <b>Autorización de comercialización requerida</b>
                      <p>Para publicar tu inmueble, es obligatorio firmar la autorización de comercialización.</p>
                    </div>
                    <button type="button" className="btn btn-primary" onClick={() => setShowAuthModal(true)}>
                      Firmar autorización
                    </button>
                  </div>
                ) : (
                  <div className="auth-done-banner">
                    Autorización firmada el {new Date(authData.fecha).toLocaleDateString('es-CO')}
                    <button type="button" className="auth-resign-btn" onClick={() => setAuthData(null)}>Volver a firmar</button>
                  </div>
                )}

                {/* ── Documentos adicionales ── */}
                <div className="sell-docs-section">
                  <div className="sell-section-title">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                      <polyline points="14 2 14 8 20 8"/>
                      <line x1="16" y1="13" x2="8" y2="13"/>
                      <line x1="16" y1="17" x2="8" y2="17"/>
                      <polyline points="10 9 9 9 8 9"/>
                    </svg>
                    Documentos adicionales (opcional)
                  </div>
                  <p className="sell-docs-hint">Puedes adjuntar escritura, certificado de tradición, paz y salvo, etc. Solo PDF o Word. El admin los revisará desde el panel.</p>
                  <label className="sell-docs-upload-btn">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                      <polyline points="17 8 12 3 7 8"/>
                      <line x1="12" y1="3" x2="12" y2="15"/>
                    </svg>
                    Subir documentos
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                      multiple
                      style={{ display: 'none' }}
                      onChange={async (e) => {
                        const files = Array.from(e.target.files || [])
                        const MAX_SIZE = 2 * 1024 * 1024 // 2 MB por archivo
                        const oversized = files.filter(f => f.size > MAX_SIZE)
                        if (oversized.length > 0) {
                          setFormError(`Archivo(s) demasiado grande(s): ${oversized.map(f => f.name).join(', ')}. El límite es 2 MB por archivo.`)
                          e.target.value = ''
                          return
                        }
                        const processed = await Promise.all(files.map(f => new Promise((resolve) => {
                          const reader = new FileReader()
                          reader.onload = () => resolve({ name: f.name, size: f.size, type: f.type, data: reader.result })
                          reader.readAsDataURL(f)
                        })))
                        setDocuments(prev => [...prev, ...processed])
                        e.target.value = ''
                      }}
                    />
                  </label>
                  {documents.length > 0 && (
                    <div className="sell-docs-list">
                      {documents.map((doc, i) => (
                        <div key={i} className="sell-doc-item">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                            <polyline points="14 2 14 8 20 8"/>
                          </svg>
                          <span>{doc.name}</span>
                          <span className="sell-doc-size">{(doc.size / 1024).toFixed(0)} KB</span>
                          <button type="button" onClick={() => setDocuments(prev => prev.filter((_, j) => j !== i))}>✕</button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="sell-form-footer">
                  <button type="submit" className="btn btn-primary sell-submit-btn" disabled={!authData || submitting} aria-busy={submitting} title={!authData ? 'Debes firmar la autorización de comercialización para continuar' : undefined}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                    Publicar inmueble
                  </button>
                  <p className="sell-form-note">
                    Tu inmueble quedará <strong>pendiente de aprobación</strong>. Una vez el administrador lo revise, aparecerá en el portal.
                  </p>
                  <p className="sell-legal-notice">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6b7a8d" strokeWidth="2" style={{verticalAlign:'middle',marginRight:'4px'}}>
                      <circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>
                    </svg>
                    La publicación es <strong>gratuita</strong>. Al cerrar exitosamente el negocio, se aplica una comisión de acuerdo a la autorización de comercialización firmada.
                  </p>
                </div>

              </form>
            </div>
          )}

          {/* ── TAB: Aliados / Importar desde Wasi ── */}
          {dashTab === 'aliados' && (
            <div className="sell-aliados-wrap">
              <div className="sell-form-header">
                <h2>🤝 Importar inmueble desde Wasi</h2>
                <p>Pega el enlace de un inmueble de Wasi y lo importamos automáticamente al portal.</p>
              </div>

              {wasiSuccess ? (
                <div className="sell-success-banner">
                  ✅ ¡Inmueble importado con éxito! Quedará visible cuando el administrador lo apruebe.
                </div>
              ) : (
                <>
                  {/* URL input */}
                  <div className="aliados-url-row">
                    <input
                      className="aliados-url-input"
                      type="url"
                      placeholder="https://info.wasi.co/inmuebles/CODIGO/..."
                      value={wasiUrl}
                      onChange={e => { setWasiUrl(e.target.value); setWasiError(''); setWasiPreview(null) }}
                    />
                    <button className="aliados-search-btn btn btn-primary" onClick={handleWasiSearch} disabled={wasiBusy}>
                      {wasiBusy ? '⏳ Buscando…' : '🔍 Buscar'}
                    </button>
                  </div>
                  {wasiError && <p className="aliados-error">{wasiError}</p>}

                  {/* Preview + edit form */}
                  {wasiPreview && (
                    <div className="aliados-preview-card">
                      {!wasiPreview._manual && wasiPreview.image && (
                        <img src={wasiPreview.image} alt="Preview" className="aliados-preview-img" />
                      )}
                      <div className="aliados-preview-body">
                        <h3 className="aliados-preview-title">
                          {wasiPreview._manual
                            ? '✏️ Completa los datos manualmente'
                            : `✅ Inmueble encontrado — ${wasiPreview.photos?.length || 1} foto${(wasiPreview.photos?.length || 1) !== 1 ? 's' : ''} · verifica y ajusta los datos`}
                        </h3>
                        <div className="sell-form-grid">
                          <div className="sell-field">
                            <label>Título *</label>
                            <input value={wasiManual.titulo || ''} onChange={e => setWasiManual(f => ({...f, titulo: e.target.value}))} placeholder="Título del inmueble" />
                          </div>
                          <div className="sell-field">
                            <label>Precio</label>
                            <input value={wasiManual.precio || ''} onChange={e => setWasiManual(f => ({...f, precio: e.target.value}))} placeholder="Ej: 450000000" />
                          </div>
                          <div className="sell-field">
                            <label>Zona / Barrio *</label>
                            <input value={wasiManual.zona || ''} onChange={e => setWasiManual(f => ({...f, zona: e.target.value}))} placeholder="Ej: Rodadero, Santa Marta" />
                          </div>
                          <div className="sell-field">
                            <label>Tipo</label>
                            <select value={wasiManual.tipo || 'Apartamento'} onChange={e => setWasiManual(f => ({...f, tipo: e.target.value}))}>
                              {['Apartamento','Casa','Apartaestudio','Local comercial','Lote / Terreno','Finca / Cabaña','Bodega','Penthouse'].map(t => (
                                <option key={t}>{t}</option>
                              ))}
                            </select>
                          </div>
                          <div className="sell-field">
                            <label>Negocio</label>
                            <select value={wasiManual.negocio || 'venta'} onChange={e => setWasiManual(f => ({...f, negocio: e.target.value}))}>
                              <option value="venta">Venta</option>
                              <option value="arriendo">Arriendo</option>
                            </select>
                          </div>
                        </div>
                        {wasiError && <p className="aliados-error">{wasiError}</p>}
                        <div className="aliados-actions">
                          <button className="btn btn-primary" onClick={handleWasiImport}>
                            📥 Importar al portal
                          </button>
                          <button className="btn btn-outline" onClick={() => { setWasiPreview(null); setWasiUrl(''); setWasiError('') }}>
                            Cancelar
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* How to use */}
                  {!wasiPreview && (
                    <div className="aliados-how">
                      <h4>¿Cómo funciona?</h4>
                      <ol>
                        <li>Ve a <a href="https://wasi.co" target="_blank" rel="noopener">wasi.co</a> y abre el inmueble que quieres importar</li>
                        <li>Copia la URL de la barra del navegador</li>
                        <li>Pégala aquí y haz clic en <b>Buscar</b></li>
                        <li>Verifica los datos y haz clic en <b>Importar al portal</b></li>
                      </ol>
                      <p className="aliados-note">💡 Los inmuebles importados aparecen en Comprar o Arrendar con la etiqueta <b>Aliado</b> y el admin recibe una notificación.</p>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* ── TAB: Mis publicaciones ── */}
          {dashTab === 'my' && (
            <div className="sell-my-wrap">
              {myListings.length === 0 ? (
                <div className="sell-empty-state">
                  <div className="sell-empty-icon">🏠</div>
                  <h3>Aún no has publicado ningún inmueble</h3>
                  <p>Publica tu primera propiedad y empieza a recibir interesados.</p>
                  <button className="btn btn-primary" onClick={() => setDashTab('form')}>
                    Publicar mi primer inmueble
                  </button>
                </div>
              ) : (
                <>
                  <div className="sell-my-header">
                    <h2>Tus inmuebles publicados <span>({myListings.length})</span></h2>
                    <button className="btn btn-primary" onClick={() => setDashTab('form')}>+ Nueva publicación</button>
                  </div>
                  <div className="sell-my-grid">
                    {myListings.map(l => (
                      <div key={l.id} className="sell-my-card">
                        <ListingGallery photos={l.photos} mainImage={l.image} />
                        <div className="sell-my-card-body">
                          <div className="sell-my-card-meta">
                            <span className={'tag ' + (l.tagClass || '')}>{l.tag}</span>
                            <span className="sell-my-type">{l.tipo}</span>
                          </div>
                          <div className="sell-my-price">{l.price} <small>{l.currency}</small></div>
                          <div className="sell-my-title">{l.titulo}</div>
                          <div className="sell-my-zone">📍 {l.zone}</div>
                          <div className="sell-my-specs">
                            {(l.specs || []).map((s, i) => (
                              <span key={i}>{specIcon(s)}<b>{s.value}</b> {s.label}</span>
                            ))}
                          </div>
                          {/* Estado real del inmueble */}
                          <div className={'sell-my-status estado-' + (l.estado || 'pendiente')}>
                            <span className="sell-my-status-dot" />
                            {l.estado === 'aprobado'  && 'Aprobado · Visible en portal'}
                            {l.estado === 'rechazado' && 'Rechazado · Contacta al admin'}
                            {(!l.estado || l.estado === 'pendiente') && 'Pendiente de aprobación'}
                            {l.photos?.length > 0 && <span className="sell-my-photo-count"> · {l.photos.length} foto{l.photos.length !== 1 ? 's' : ''}</span>}
                          </div>
                          {/* Estadísticas en tiempo real */}
                          <div className="sell-my-stats">
                            <div className="sell-my-stat">
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                              <span>{getViewCount(l.id)} vistas</span>
                            </div>
                            <div className="sell-my-stat">
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                              <span>{leadCounts[l.id] ?? 0} contactos</span>
                            </div>
                            <div className="sell-my-stat">
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                              <span>{l.createdAt ? Math.max(1, Math.round((Date.now() - new Date(l.createdAt)) / 86400000)) : 0} días publicado</span>
                            </div>
                            {l.documentos_adjuntos?.length > 0 && (
                              <div className="sell-my-stat">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                                <span>{l.documentos_adjuntos.length} doc{l.documentos_adjuntos.length !== 1 ? 's' : ''}</span>
                              </div>
                            )}
                          </div>
                          <div className="sell-my-code">Código: {l.codigo_interno || l.codigo || l.id}</div>
                          <div className="sell-my-actions">
                            <button
                              type="button"
                              className="btn btn-outline sell-my-view-btn"
                              onClick={() => window.open(propertyUrl(l), '_blank')}
                            >
                              Ver en portal
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

        </div>
      </div>

      {showAuthModal && (
        <AuthorizationModal
          onClose={() => setShowAuthModal(false)}
          onAccept={(data) => { setAuthData(data); setShowAuthModal(false) }}
          user={user}
        />
      )}

    </div>
  )
}
