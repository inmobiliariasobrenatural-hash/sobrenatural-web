import { useState, useEffect, useCallback } from 'react'
import PropertyDetail from './PropertyDetail.jsx'
import { db } from '../firebase.js'
import { collection, doc, getDoc, getDocs, query, where, limit } from 'firebase/firestore'
import { normalizeCode } from '../utils/normalizeCode.js'
import { codeFromUrl, propertyUrl } from '../utils/slugify.js'
import { wasiListings } from '../data/wasiListings.js'

async function findInFirestore(key) {
  try {
    const snap = await getDoc(doc(db, 'listings', key))
    if (snap.exists()) return { ...snap.data(), id: snap.id }

    const q1 = query(collection(db, 'listings'), where('codigo_interno', '==', key), limit(1))
    const s1 = await getDocs(q1)
    if (!s1.empty) return { ...s1.docs[0].data(), id: s1.docs[0].id }

    const q2 = query(collection(db, 'listings'), where('codigo', '==', key), limit(1))
    const s2 = await getDocs(q2)
    if (!s2.empty) return { ...s2.docs[0].data(), id: s2.docs[0].id }

    return null
  } catch { return null }
}

function setMetaTags({ title, description, image, url }) {
  document.title = title
  const setMeta = (sel, attr, val) => document.querySelector(sel)?.setAttribute(attr, val)
  setMeta('meta[name="description"]',        'content', description)
  setMeta('meta[property="og:title"]',       'content', title)
  setMeta('meta[property="og:description"]', 'content', description)
  setMeta('meta[property="og:image"]',       'content', image)
  setMeta('meta[property="og:url"]',         'content', url)
  setMeta('meta[property="og:type"]',        'content', 'article')
  let canon = document.querySelector('link[rel="canonical"]')
  if (!canon) {
    canon = document.createElement('link')
    canon.setAttribute('rel', 'canonical')
    document.head.appendChild(canon)
  }
  canon.setAttribute('href', url)
}

function applyMeta(p) {
  const title = `${p.title || p.titulo || 'Inmueble'} en ${p.zone || p.zona || 'Santa Marta'} | Grupo Sobrenatural`
  const desc  = `${p.price || ''} ${p.currency || 'COP'} — ${p.title || p.titulo || ''} en ${p.zone || p.zona || 'Santa Marta'}. ${(p.specs || []).map(s => s.value + ' ' + s.label).join(', ')}.`
  const img   = p.image || p.photos?.[0] || ''
  const url   = window.location.origin + window.location.pathname
  setMetaTags({ title, description: desc, image: img, url })
}

export default function InmueblePage({ userListings = [], user = null, onNeedLogin }) {
  const [property, setProperty] = useState(null)
  const [loading,  setLoading]  = useState(true)

  // Carga el inmueble que corresponde a la URL actual.
  const loadFromUrl = useCallback(() => {
    const key = codeFromUrl()
    if (!key) { setProperty(null); setLoading(false); return }
    setLoading(true)
    findInFirestore(key).then(p => {
      if (p) { setProperty(p); setLoading(false); applyMeta(p); return }
      // Buscar en el caché local de Wasi
      const wasiMatch = wasiListings.find(l =>
        String(l.codigo) === String(key) ||
        String(l.id) === String(key) ||
        l.id === `wasi-${key}-venta` ||
        l.id === `wasi-${key}-arriendo`
      )
      setProperty(wasiMatch || null)
      setLoading(false)
      if (wasiMatch) applyMeta(wasiMatch)
    })
  }, [])

  useEffect(() => {
    loadFromUrl()
    // Reacciona al botón atrás/adelante del navegador (navegación entre inmuebles).
    const onPop = () => loadFromUrl()
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [loadFromUrl])

  // Abrir un inmueble similar en una pestaña nueva (no pierde la ficha actual).
  const handleSelectProperty = useCallback((full) => {
    if (!full) return
    window.open(propertyUrl(full), '_blank', 'noopener')
  }, [])

  // "Volver": si hay historial, regresa; si se entró por enlace directo, va al inicio.
  const handleBack = useCallback(() => {
    if (window.history.length > 1) history.back()
    else window.location.href = '/'
  }, [])

  if (loading) {
    return (
      <div className="page-skeleton" aria-busy="true" aria-label="Cargando inmueble">
        <div className="page-skeleton-bar" />
        <div className="page-skeleton-bar short" />
        <div className="page-skeleton-cards">
          {[0, 1, 2].map(i => <div key={i} className="page-skeleton-card" />)}
        </div>
      </div>
    )
  }

  if (!property) {
    return (
      <div style={{ padding: '80px 24px', textAlign: 'center', minHeight: '60vh' }}>
        <h2 style={{ fontSize: '1.5rem', marginBottom: 12 }}>Inmueble no encontrado</h2>
        <p style={{ color: '#767676', marginBottom: 24 }}>El enlace puede estar desactualizado o el inmueble ya no está disponible.</p>
        <a href="/" className="btn btn-primary">Ver todos los inmuebles</a>
      </div>
    )
  }

  return (
    <PropertyDetail
      property={property}
      onBack={handleBack}
      onSelectProperty={handleSelectProperty}
      user={user}
      onNeedLogin={onNeedLogin}
      userListings={userListings}
    />
  )
}
