import { useState, useMemo, useEffect, useRef } from 'react'

const AMENITIES_LIST = [
  { key: 'piscina',       label: 'Piscina',           group: 'Áreas comunes' },
  { key: 'gimnasio',      label: 'Gimnasio',          group: 'Áreas comunes' },
  { key: 'salon',         label: 'Salón comunal',     group: 'Áreas comunes' },
  { key: 'terraza',       label: 'Terraza',           group: 'Áreas comunes' },
  { key: 'bbq',           label: 'BBQ / Parrilla',    group: 'Áreas comunes' },
  { key: 'jacuzzi',       label: 'Jacuzzi',           group: 'Áreas comunes' },
  { key: 'ascensor',      label: 'Ascensor',          group: 'Edificio' },
  { key: 'vigilancia',    label: 'Vigilancia 24h',    group: 'Edificio' },
  { key: 'planta',        label: 'Planta eléctrica',  group: 'Edificio' },
  { key: 'urb_cerrada',   label: 'Urb. cerrada',      group: 'Edificio' },
  { key: 'deposito',      label: 'Depósito',          group: 'Edificio' },
  { key: 'balcon',        label: 'Balcón',            group: 'Unidad' },
  { key: 'aire',          label: 'Aire acondicionado',group: 'Unidad' },
  { key: 'amoblado',      label: 'Amoblado',          group: 'Unidad' },
  { key: 'vista_mar',     label: 'Vista al mar',      group: 'Unidad' },
  { key: 'turistico',     label: 'Permiso turístico', group: 'Unidad' },
]
import { slugify } from '../utils/slugify.js'
import { wasiListings } from '../data/wasiListings.js'
import {
  getLeads, updateLeadStatus, getAllStats, getViewCount,
  getNotifications, markAllNotificationsRead,
} from '../utils/notify.js'
import { getBlogPostsFirestore, saveBlogPostFirestore, deleteBlogPostFirestore } from '../services/blogService.js'
import { uploadListingPhotos } from '../services/cloudinaryService.js'
import { renderContent } from '../utils/renderMarkdown.jsx'

// ── Helpers ──────────────────────────────────────────────────────────────────
function fmt(n) { return typeof n === 'number' ? n.toLocaleString('es-CO') : n }

// ════════════════════════════════════════════════════════════════════════════
export default function AdminPage({
  user, onLogout,
  allUsers = [],
  userListings, onUpdateListing, onDeleteListing,
  hiddenIds, onToggleHide,
  onApproveListing, onRejectListing, onSetDestacado,
  onUpdateUserRole, onDeleteUser,
}) {
  const [tab, setTab]           = useState('listings')
  const [filter, setFilter]     = useState('all')   // all | venta | arriendo | user | wasi
  const [search, setSearch]     = useState('')
  const [adminPage, setAdminPage] = useState(1)
  const ADMIN_PAGE_SIZE = 20
  const [editing, setEditing]   = useState(null)    // listing being edited
  const [editForm, setEditForm] = useState({})
  const [confirm, setConfirm]   = useState(null)    // id to confirm delete/hide
  const [photoUrlDraft, setPhotoUrlDraft] = useState('')
  const [authPreview, setAuthPreview] = useState(null)

  // Blog (Firestore)
  const [blogPosts, setBlogPosts] = useState([])
  const [blogEditing, setBlogEditing] = useState(null)
  const [blogSaving, setBlogSaving] = useState(false)
  const [blogSaveError, setBlogSaveError] = useState('')
  const [blogForm, setBlogForm] = useState({ titulo: '', contenido: '', resumen: '', imagen: '', categoria: 'Mercado', seo_title: '', seo_desc: '', pinned: false, anuncio: false })
  const [blogPreview, setBlogPreview] = useState(false)
  const blogContentRef = useRef(null)

  // Inserta marcado Markdown en la posición del cursor del editor de contenido.
  const insertMd = (before, after = '', placeholder = '') => {
    const ta = blogContentRef.current
    if (!ta) { setBlogForm(f => ({ ...f, contenido: (f.contenido || '') + before + placeholder + after })); return }
    const s = ta.selectionStart, e = ta.selectionEnd, v = ta.value
    const sel = v.slice(s, e) || placeholder
    const nv = v.slice(0, s) + before + sel + after + v.slice(e)
    setBlogForm(f => ({ ...f, contenido: nv }))
    requestAnimationFrame(() => { ta.focus(); const p = s + before.length + sel.length; ta.setSelectionRange(p, p) })
  }
  const BLOG_CATS = ['Inversión', 'Airbnb', 'Mercado', 'Compra-Venta', 'Arrendamiento', 'Legal', 'Guías', 'Anuncio']

  useEffect(() => {
    getBlogPostsFirestore()
      .then(setBlogPosts)
      .catch(err => console.error('[Admin] Error cargando blog:', err))
  }, [])

  // Leads (Firestore — suscripción en tiempo real)
  const [leads, setLeads] = useState([])
  const [newLeadAlert, setNewLeadAlert] = useState(false)
  const [leadFilter, setLeadFilter] = useState('all')
  const [leadSearch, setLeadSearch] = useState('')
  const leadsInitRef = useRef(false)

  useEffect(() => {
    // Suscripción onSnapshot para ver leads en tiempo real
    let unsub = null
    import('../services/leadsService.js').then(({ subscribeLeadsFirestore }) => {
      if (subscribeLeadsFirestore) {
        unsub = subscribeLeadsFirestore((newLeads) => {
          setLeads(prev => {
            if (leadsInitRef.current && newLeads.length > prev.length) {
              setNewLeadAlert(true)
              setTimeout(() => setNewLeadAlert(false), 6000)
            }
            leadsInitRef.current = true
            return newLeads
          })
        })
      } else {
        // Fallback one-time fetch
        getLeads().then(setLeads).catch(() => {})
      }
    }).catch(() => getLeads().then(setLeads))
    return () => unsub?.()
  }, [])

  const refreshLeads = () => getLeads().then(setLeads)
  const handleLeadStatus = async (id, status) => { await updateLeadStatus(id, status) }

  const filteredLeads = useMemo(() => {
    let list = leads
    if (leadFilter !== 'all') list = list.filter(l => l.status === leadFilter)
    if (leadSearch.trim()) {
      const q = leadSearch.toLowerCase()
      list = list.filter(l =>
        (l.name  || '').toLowerCase().includes(q) ||
        (l.email || '').toLowerCase().includes(q) ||
        (l.phone || '').toLowerCase().includes(q) ||
        (l.propertyTitle || '').toLowerCase().includes(q)
      )
    }
    return list
  }, [leads, leadFilter, leadSearch])

  // Notifications
  const [notifs, setNotifs]     = useState(() => getNotifications())
  const unreadCount             = useMemo(() => notifs.filter(n => !n.read).length, [notifs])
  const handleMarkAllRead       = () => { markAllNotificationsRead(); setNotifs(getNotifications()) }

  // ── Build unified listing pool ─────────────────────────────────────────────
  const allListings = useMemo(() => {
    const wasi = wasiListings.map(l => ({ ...l, _source: 'wasi' }))
    const user = (userListings || []).map(l => ({
      ...l,
      title: l.title || l.titulo,
      _source: 'user',
    }))
    return [...user, ...wasi]
  }, [userListings])

  // ── Pending listings alert ─────────────────────────────────────────────────
  const pendingListings     = useMemo(() => allListings.filter(l => l.estado === 'pendiente'), [allListings])
  const pendingCount        = pendingListings.length
  const prevPendingRef      = useRef(null)
  const [newPendingAlert, setNewPendingAlert] = useState(false)

  useEffect(() => {
    if (prevPendingRef.current !== null && pendingCount > prevPendingRef.current) {
      setNewPendingAlert(true)
      setTimeout(() => setNewPendingAlert(false), 8000)
    }
    prevPendingRef.current = pendingCount
  }, [pendingCount])

  // ── Stats ─────────────────────────────────────────────────────────────────
  const stats = useMemo(() => ({
    total:    allListings.length,
    venta:    allListings.filter(l => l.operation === 'venta' || l.negocio === 'venta').length,
    arriendo: allListings.filter(l => l.operation === 'arriendo' || l.negocio === 'arriendo').length,
    user:     allListings.filter(l => l._source === 'user').length,
    hidden:   hiddenIds.length,
  }), [allListings, hiddenIds])

  // Users from prop (reactivo — se actualiza al registrarse nuevos usuarios)
  const users = allUsers

  // Reset page when filter or search changes
  const prevFilterRef = useRef({ filter, search })
  useEffect(() => {
    if (prevFilterRef.current.filter !== filter || prevFilterRef.current.search !== search) {
      setAdminPage(1)
      prevFilterRef.current = { filter, search }
    }
  }, [filter, search])

  // ── Filtered listings ──────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    let list = allListings
    if (filter === 'venta')     list = list.filter(l => (l.operation || l.negocio) === 'venta')
    if (filter === 'arriendo')  list = list.filter(l => (l.operation || l.negocio) === 'arriendo')
    if (filter === 'user')      list = list.filter(l => l._source === 'user')
    if (filter === 'wasi')      list = list.filter(l => l._source === 'wasi')
    if (filter === 'hidden')    list = list.filter(l => hiddenIds.includes(l.id))
    if (filter === 'pendiente') list = list.filter(l => l.estado === 'pendiente')
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(l =>
        (l.title || '').toLowerCase().includes(q) ||
        (l.zone  || '').toLowerCase().includes(q) ||
        (l.type  || '').toLowerCase().includes(q)
      )
    }
    return list
  }, [allListings, filter, search, hiddenIds])

  // ── Edit handlers ──────────────────────────────────────────────────────────
  const startEdit = (listing) => {
    setEditing(listing.id)
    setEditForm({
      titulo:       listing.title || listing.titulo || '',
      price:        listing.price || '',
      zone:         listing.zone  || '',
      type:         listing.type  || '',
      tag:          listing.tag   || '',
      tagClass:     listing.tagClass || '',
      photos:       listing.photos || [],
      tags:         listing.tags || [],
      descripcion:  listing.descripcion || listing.description || '',
      habitaciones: listing.habitaciones || listing.bedrooms || '',
      banos:        listing.banos || listing.bathrooms || '',
      garajes:      listing.garajes || listing.garages || '',
      area:         listing.area || '',
      estrato:      listing.estrato || listing.stratum || '',
      negocio:      listing.negocio || listing.operation || 'venta',
      amenidades:   listing.amenidades || [],
    })
  }

  const saveEdit = () => {
    onUpdateListing(editing, {
      title:        editForm.titulo,
      titulo:       editForm.titulo,
      price:        editForm.price,
      zone:         editForm.zone,
      type:         editForm.type,
      tag:          editForm.tag,
      tagClass:     editForm.tagClass,
      photos:       editForm.photos || [],
      tags:         editForm.tags || [],
      descripcion:  editForm.descripcion,
      habitaciones: editForm.habitaciones ? Number(editForm.habitaciones) : undefined,
      banos:        editForm.banos        ? Number(editForm.banos)        : undefined,
      garajes:      editForm.garajes      ? Number(editForm.garajes)      : undefined,
      area:         editForm.area         ? Number(editForm.area)         : undefined,
      estrato:      editForm.estrato,
      negocio:      editForm.negocio,
      operation:    editForm.negocio,
      amenidades:   editForm.amenidades || [],
    })
    setEditing(null)
  }

  const ef = (field) => (e) => setEditForm(f => ({ ...f, [field]: e.target.value }))

  const addPhotosFromFiles = async (fileList) => {
    const files = Array.from(fileList || []).filter(f => f.type.startsWith('image/'))
    if (!files.length) return
    const toData = (file) => new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result)
      reader.onerror = reject
      reader.readAsDataURL(file)
    })
    const dataUrls = await Promise.all(files.map(toData))
    setEditForm(f => ({ ...f, photos: [...(f.photos || []), ...dataUrls] }))
  }

  const handleDownloadAuthDoc = (listing) => {
    const doc = listing.doc_autorizacion
    if (!doc) return alert('Este inmueble no tiene autorización de comercialización firmada.')
    const code = listing.codigo_interno || listing.id
    const fecha = doc.fecha ? new Date(doc.fecha).toLocaleDateString('es-CO', { year:'numeric', month:'long', day:'numeric' }) : new Date().toLocaleDateString('es-CO', { year:'numeric', month:'long', day:'numeric' })
    const html = `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"/>
<title>Autorización de Comercialización — ${code}</title>
<style>
  body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 32px; color: #222; font-size: 14px; }
  .membrete { display: flex; align-items: center; gap: 24px; border-bottom: 3px solid #D92228; padding-bottom: 16px; margin-bottom: 20px; }
  .membrete img { height: 80px; object-fit: contain; }
  .membrete-text strong { font-size: 18px; display: block; }
  .membrete-text em { color: #D92228; font-style: italic; }
  h2 { color: #D92228; font-size: 14px; text-transform: uppercase; letter-spacing: 0.05em; margin: 20px 0 8px; }
  .field { margin: 6px 0; } .field span { font-weight: 700; }
  .sigs { display: flex; gap: 40px; margin-top: 28px; }
  .sig-box { text-align: center; flex: 1; }
  .sig-box img { width: 100%; max-height: 100px; object-fit: contain; border: 1px solid #ddd; border-radius: 6px; background: #fafafa; }
  .sig-box p { font-size: 11px; color: #666; margin-top: 4px; }
  .selfie-box { text-align: center; margin: 20px 0; }
  .selfie-box img { max-height: 180px; border-radius: 10px; border: 2px solid #D92228; }
  table { width: 100%; border-collapse: collapse; margin: 12px 0; }
  td { padding: 6px 10px; border: 1px solid #ddd; vertical-align: top; }
  td:first-child { font-weight: 700; background: #f5f5f5; width: 40%; }
  .footer { margin-top: 32px; font-size: 11px; color: #999; border-top: 1px solid #eee; padding-top: 12px; }
  @media print { body { padding: 16px; } }
</style></head><body>
<div class="membrete">
  <img src="${window.location.origin}/logo-sobrenatural.png" alt="Logo" />
  <div class="membrete-text"><strong>GRUPO SOBRENATURAL</strong><em>"MARCANDO LA DIFERENCIA"</em><br/>SOBRENATURAL GROUP S.A.S · NIT 901831951-3</div>
</div>
<h2>Autorización de Comercialización del Inmueble</h2>
<p>Código de referencia: <strong>${code}</strong> &nbsp;·&nbsp; Fecha de firma: <strong>${fecha}</strong></p>
<table>
  <tr><td>Firmante</td><td>${doc.firmante || '—'}</td></tr>
  <tr><td>Cédula de ciudadanía</td><td>${doc.cc || '—'}</td></tr>
  <tr><td>Correo electrónico</td><td>${doc.email || '—'}</td></tr>
  <tr><td>Teléfono</td><td>${doc.telefono || '—'}</td></tr>
  <tr><td>Dirección del inmueble</td><td>${doc.direccion || '—'}</td></tr>
  <tr><td>Matrícula inmobiliaria</td><td>${doc.matricula || '—'}</td></tr>
  <tr><td>Referencia catastral</td><td>${doc.catastral || '—'}</td></tr>
  <tr><td>Valor (letras)</td><td>${doc.valorLetras || '—'}</td></tr>
  <tr><td>Valor (números)</td><td>${doc.valorNumeros || '—'}</td></tr>
  <tr><td>Tipo de negocio</td><td>${doc.negocio || '—'}</td></tr>
  <tr><td>Exclusividad</td><td>${doc.exclusividad === 'con' ? 'CON EXCLUSIVIDAD' : 'SIN EXCLUSIVIDAD'}</td></tr>
  <tr><td>Domicilio</td><td>${doc.domicilio || '—'}</td></tr>
  <tr><td>Método</td><td>${doc.metodo || 'digital'}</td></tr>
</table>
${doc.selfie ? `<div class="selfie-box"><p><strong>Verificación de identidad (selfie)</strong></p><img src="${doc.selfie}" alt="Selfie verificación"/></div>` : ''}
<div class="sigs">
  ${doc.firma ? `<div class="sig-box"><img src="${doc.firma}" alt="Firma"/><p>Firma del propietario</p><p style="font-weight:700">${doc.firmante || ''}</p><p>C.C. ${doc.cc || ''}</p></div>` : ''}
  ${doc.huella ? `<div class="sig-box"><img src="${doc.huella}" alt="Huella"/><p>Huella dactilar</p></div>` : ''}
</div>
<div class="footer">Documento generado por el sistema de Grupo Sobrenatural Inmobiliaria · ${new Date().toLocaleString('es-CO')} · Firmado digitalmente por el propietario</div>
<script>window.onload=()=>{window.print()}</script>
</body></html>`
    const blob = new Blob([html], { type: 'text/html; charset=utf-8' })
    const url  = URL.createObjectURL(blob)
    window.open(url, '_blank')
    setTimeout(() => URL.revokeObjectURL(url), 30000)
  }

  const handleDownloadListing = async (listing) => {
    const data = JSON.stringify({
      codigo:      listing.codigo_interno || listing.codigo || listing.id,
      titulo:      listing.title || listing.titulo,
      precio:      listing.price,
      zona:        listing.zone,
      tipo:        listing.type,
      descripcion: listing.descripcion || '',
      specs:       listing.specs,
      estado:      listing.estado,
      createdAt:   listing.createdAt,
      contacto:    { nombre: listing.userName, userId: listing.userId },
      doc_firmado: listing.doc_autorizacion ? '(incluido en carpeta)' : 'No disponible',
    }, null, 2)

    const link = document.createElement('a')
    const code = listing.codigo_interno || listing.codigo || listing.id
    const timestamp = new Date().toISOString().split('T')[0]

    try {
      const JSZipModule = await import('jszip')
      const JSZip = JSZipModule.default || JSZipModule
      const zip = new JSZip()
      zip.file(`${code}_datos.json`, data)
      if (listing.doc_autorizacion?.firma) {
        zip.file(`${code}_autorizacion.png`, listing.doc_autorizacion.firma.split(',')[1], { base64: true })
      }
      if (listing.doc_autorizacion?.selfie) {
        zip.file(`${code}_selfie.jpg`, listing.doc_autorizacion.selfie.split(',')[1], { base64: true })
      }
      const photos = listing.photos || []
      photos.forEach((p, i) => {
        if (p?.startsWith('data:')) {
          zip.file(`foto_${i+1}.jpg`, p.split(',')[1], { base64: true })
        }
      })
      const blob = await zip.generateAsync({ type: 'blob' })
      link.href = URL.createObjectURL(blob)
      link.download = `inmueble_${code}_${timestamp}.zip`
    } catch {
      link.href = 'data:application/json;charset=utf-8,' + encodeURIComponent(data)
      link.download = `inmueble_${code}_${timestamp}.json`
    }
    link.click()
  }

  // ── Render ─────────────────────────────────════════════════════════════════
  return (
    <div className="admin-page">

      {/* Toast nuevo lead */}
      {newLeadAlert && (
        <div className="admin-lead-toast" role="alert">
          🔔 <strong>Nuevo lead recibido</strong> — Ve a la pestaña Leads para verlo.
          <button onClick={() => { setNewLeadAlert(false); setTab('leads') }} className="admin-lead-toast-btn">Ver ahora</button>
          <button onClick={() => setNewLeadAlert(false)} className="admin-lead-toast-close">✕</button>
        </div>
      )}

      {/* Toast nuevo inmueble pendiente */}
      {newPendingAlert && (
        <div className="admin-lead-toast" role="alert" style={{ background: '#fff7ed', borderColor: '#f97316', top: newLeadAlert ? 120 : 72 }}>
          🏠 <strong>Nuevo inmueble para revisar</strong> — Un propietario publicó un inmueble.
          <button onClick={() => { setNewPendingAlert(false); setTab('listings'); setFilter('pendiente') }} className="admin-lead-toast-btn">Revisar ahora</button>
          <button onClick={() => setNewPendingAlert(false)} className="admin-lead-toast-close">✕</button>
        </div>
      )}

      {/* Header */}
      <div className="admin-header">
        <div className="container">
          <div className="admin-header-inner">
            <div className="admin-header-left">
              <span className="admin-badge">🔐 Admin</span>
              <div>
                <h1 className="admin-title">Panel de Administración</h1>
                <p className="admin-sub">Grupo Sobrenatural · {user?.email}</p>
              </div>
            </div>
            <button className="btn btn-outline" onClick={onLogout}>Cerrar sesión</button>
          </div>

          {/* Tabs */}
          <div className="admin-tabs">
            {[
              { key: 'listings',  label: `🏠 Inmuebles${pendingCount > 0 ? ` (${pendingCount} ⏳)` : ''}` },
              { key: 'leads',     label: `💬 Leads${leads.filter(l=>l.status==='nuevo').length > 0 ? ` (${leads.filter(l=>l.status==='nuevo').length})` : ''}` },
              { key: 'notifs',    label: `🔔 Notificaciones${unreadCount > 0 ? ` (${unreadCount})` : ''}` },
              { key: 'blog',      label: `📝 Blog (${blogPosts.length})` },
              { key: 'users',     label: '👥 Usuarios' },
              { key: 'stats',     label: '📊 Estadísticas' },
            ].map(t => (
              <button
                key={t.key}
                className={'admin-tab' + (tab === t.key ? ' active' : '')}
                onClick={() => setTab(t.key)}
              >{t.label}</button>
            ))}
          </div>
        </div>
      </div>

      <div className="admin-body">
        <div className="container">

          {/* ══ TAB: LEADS ══ */}
          {tab === 'leads' && (
            <div className="admin-leads-wrap">
              <div className="admin-section-header">
                <h2>Leads recibidos <span>({filteredLeads.length})</span></h2>
                <button className="btn btn-outline" style={{fontSize:'13px'}} onClick={refreshLeads}>↻ Actualizar</button>
              </div>

              {/* Toolbar */}
              <div className="admin-listings-toolbar">
                <div className="admin-search-wrap" style={{maxWidth:'300px'}}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
                  <input type="text" value={leadSearch} onChange={e => setLeadSearch(e.target.value)} placeholder="Buscar por nombre, correo, inmueble…" className="admin-search-input" />
                </div>
                <div className="admin-filter-chips">
                  {[
                    { key: 'all',       label: `Todos (${leads.length})` },
                    { key: 'nuevo',     label: `Nuevos (${leads.filter(l=>l.status==='nuevo').length})` },
                    { key: 'contactado',label: `Contactados (${leads.filter(l=>l.status==='contactado').length})` },
                    { key: 'cerrado',   label: `Cerrados (${leads.filter(l=>l.status==='cerrado').length})` },
                  ].map(f => (
                    <button key={f.key} className={'admin-chip' + (leadFilter === f.key ? ' active' : '')} onClick={() => setLeadFilter(f.key)}>{f.label}</button>
                  ))}
                </div>
              </div>

              {filteredLeads.length === 0 ? (
                <div className="admin-empty">No hay leads{leadFilter !== 'all' ? ' con este filtro' : ' registrados todavía'}.</div>
              ) : (
                <div className="admin-leads-list">
                  {filteredLeads.map(lead => (
                    <div key={lead.id} className={'admin-lead-row status-' + lead.status}>
                      <div className="admin-lead-info">
                        <div className="admin-lead-name">{lead.name || '—'}</div>
                        <div className="admin-lead-property">
                          🏠 {lead.propertyTitle || '—'}
                          {lead.propertyCodigo && <span style={{marginLeft:'8px',fontSize:'12px',color:'#888',fontWeight:'normal'}}>• Cód. {lead.propertyCodigo}</span>}
                        </div>
                        <div className="admin-lead-contacts">
                          {lead.phone && <a href={'tel:' + lead.phone} className="admin-lead-chip phone">📞 {lead.phone}</a>}
                          {lead.email && <a href={'mailto:' + lead.email} className="admin-lead-chip email">✉️ {lead.email}</a>}
                        </div>
                        {lead.msg && <div className="admin-lead-msg">"{lead.msg}"</div>}
                        <div className="admin-lead-date">{new Date(lead.createdAt).toLocaleString('es-CO')}</div>
                      </div>
                      <div className="admin-lead-actions">
                        <span className={'admin-lead-status-badge status-' + lead.status}>{lead.status}</span>
                        <select
                          className="admin-lead-select"
                          value={lead.status}
                          onChange={e => handleLeadStatus(lead.id, e.target.value)}
                        >
                          <option value="nuevo">Nuevo</option>
                          <option value="contactado">Contactado</option>
                          <option value="cerrado">Cerrado</option>
                        </select>
                        {lead.phone && (
                          <a
                            href={`https://wa.me/${lead.phone.replace(/\D/g,'')}?text=${encodeURIComponent('Hola ' + (lead.name||'') + ', vi tu consulta sobre "' + (lead.propertyTitle||'el inmueble') + '".')}`}
                            target="_blank"
                            rel="noopener"
                            className="admin-action-btn show"
                            style={{textDecoration:'none'}}
                          >📲 WhatsApp</a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ══ TAB: NOTIFICACIONES ══ */}
          {tab === 'notifs' && (
            <div className="admin-notifs-wrap">
              <div className="admin-section-header">
                <h2>Notificaciones <span>({notifs.length})</span></h2>
                {unreadCount > 0 && (
                  <button className="btn btn-outline" style={{fontSize:'13px'}} onClick={handleMarkAllRead}>
                    ✓ Marcar todas leídas
                  </button>
                )}
              </div>
              {notifs.length === 0 ? (
                <div className="admin-empty">No hay notificaciones todavía.</div>
              ) : (
                <div className="admin-notifs-list">
                  {notifs.map(n => (
                    <div key={n.id} className={'admin-notif-row' + (n.read ? '' : ' unread')}>
                      <div className="admin-notif-icon">
                        {n.type === 'lead'    ? '💬' :
                         n.type === 'listing' ? '🏠' :
                         n.type === 'aliado'  ? '🤝' : '🔔'}
                      </div>
                      <div className="admin-notif-body">
                        <div className="admin-notif-title">
                          {n.type === 'lead'    && `Nuevo lead de ${n.data?.name || 'usuario'} sobre "${n.data?.propertyTitle || '—'}"${n.data?.propertyCodigo ? ` (Cód. ${n.data.propertyCodigo})` : ''}`}
                          {n.type === 'listing' && `Nuevo inmueble publicado: "${n.data?.title || n.data?.titulo || '—'}"`}
                          {n.type === 'aliado'  && `Inmueble importado de Wasi: "${n.data?.title || '—'}"`}
                          {!['lead','listing','aliado'].includes(n.type) && `Evento: ${n.type}`}
                        </div>
                        <div className="admin-notif-date">{new Date(n.createdAt).toLocaleString('es-CO')}</div>
                      </div>
                      {!n.read && <div className="admin-notif-dot" />}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ══ TAB: ESTADÍSTICAS ══ */}
          {tab === 'stats' && (
            <div className="admin-stats-grid">
              {[
                { label: 'Total inmuebles', value: stats.total, color: '#1565c0', icon: '🏠' },
                { label: 'En venta',        value: stats.venta, color: '#d32f2f', icon: '🏷️' },
                { label: 'En arriendo',     value: stats.arriendo, color: '#2e7d32', icon: '🔑' },
                { label: 'Leads totales',   value: leads.length, color: '#ad1457', icon: '💬' },
                { label: 'Leads nuevos',    value: leads.filter(l=>l.status==='nuevo').length, color: '#f57f17', icon: '🔔' },
                { label: 'De propietarios', value: stats.user, color: '#6a1b9a', icon: '👤' },
                { label: 'Usuarios reg.',   value: users.length, color: '#e65100', icon: '👥' },
                { label: 'Ocultos',         value: stats.hidden, color: '#546e7a', icon: '🚫' },
              ].map(s => (
                <div key={s.label} className="admin-stat-card" style={{ borderTop: `4px solid ${s.color}` }}>
                  <div className="admin-stat-icon">{s.icon}</div>
                  <div className="admin-stat-value" style={{ color: s.color }}>{fmt(s.value)}</div>
                  <div className="admin-stat-label">{s.label}</div>
                </div>
              ))}
            </div>
          )}

          {/* ══ TAB: BLOG ══ */}
          {tab === 'blog' && (
            <div className="admin-blog">
              {blogEditing === null ? (
                <>
                  <div className="admin-section-head">
                    <h3>Artículos del Blog</h3>
                    <button className="btn btn-primary" onClick={() => { setBlogForm({ titulo: '', contenido: '', resumen: '', imagen: '', categoria: 'Mercado', seo_title: '', seo_desc: '', pinned: false, anuncio: false }); setBlogEditing('new') }}>
                      + Nuevo artículo
                    </button>
                  </div>
                  <div className="admin-blog-list">
                    {blogPosts.length === 0 && <p style={{ color: '#6b7a8d', textAlign: 'center', padding: '40px 0' }}>No hay artículos aún. ¡Crea el primero!</p>}
                    {blogPosts.map(post => (
                      <div key={post.id} className="admin-blog-item">
                        {post.imagen && <img src={post.imagen} alt={post.titulo} className="admin-blog-thumb" />}
                        <div className="admin-blog-info">
                          <strong>{post.titulo}{post.pinned && <span style={{marginLeft:'8px',fontSize:'0.75rem',background:'#fef3c7',color:'#92400e',padding:'2px 8px',borderRadius:'99px'}}>📌 Fijado</span>}{post.anuncio && <span style={{marginLeft:'8px',fontSize:'0.75rem',background:'#e0f2fe',color:'#075985',padding:'2px 8px',borderRadius:'99px'}}>📢 Anuncio</span>}</strong>
                          <span className="admin-blog-cat">{post.categoria}</span>
                          <span className="admin-blog-date">{new Date(post.createdAt).toLocaleDateString('es-CO')}</span>
                          <p>{post.resumen?.slice(0, 120)}...</p>
                        </div>
                        <div className="admin-blog-actions">
                          <button className="btn btn-outline" style={{ fontSize: '0.8rem', padding: '6px 12px' }}
                            onClick={() => { setBlogForm({...post, pinned: !!post.pinned, anuncio: !!post.anuncio}); setBlogEditing(post.id) }}>Editar</button>
                          <button className="btn" style={{ background: '#fef2f2', color: '#ef4444', border: '1px solid #fca5a5', fontSize: '0.8rem', padding: '6px 12px' }}
                            onClick={async () => { await deleteBlogPostFirestore(post.id); getBlogPostsFirestore().then(setBlogPosts) }}>Eliminar</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="admin-blog-editor blogx">
                  {/* Barra superior con acciones (siempre visible) */}
                  <div className="blogx-topbar">
                    <button className="blogx-back" onClick={() => setBlogEditing(null)}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="15 18 9 12 15 6"/></svg>
                      Volver
                    </button>
                    <span className="blogx-crumb">{blogEditing === 'new' ? 'Nuevo artículo' : 'Editar artículo'}</span>
                    <div className="blogx-topbar-actions">
                      <button className="btn btn-outline" onClick={() => setBlogEditing(null)}>Cancelar</button>
                      <button className="btn btn-primary" disabled={blogSaving} aria-busy={blogSaving} onClick={async () => {
                        if (!blogForm.titulo.trim() || !blogForm.resumen.trim() || !blogForm.contenido.trim()) {
                          setBlogSaveError('El título, resumen y contenido son obligatorios.')
                          return
                        }
                        setBlogSaveError('')
                        const newSlug = slugify(blogForm.titulo)
                        const slugConflict = blogPosts.find(p =>
                          p.slug === newSlug && (blogEditing === 'new' || p.id !== blogEditing)
                        )
                        if (slugConflict) {
                          setBlogSaveError(`Ya existe otro artículo con este slug ("${newSlug}"). Modifica el título.`)
                          return
                        }
                        setBlogSaving(true)
                        try {
                          let imagen = blogForm.imagen
                          if (imagen && imagen.startsWith('data:')) {
                            const urls = await uploadListingPhotos([imagen], 'blog')
                            imagen = urls[0] || ''
                          }
                          const post = {
                            ...blogForm,
                            imagen,
                            id: blogEditing !== 'new' ? blogEditing : undefined,
                            slug: newSlug,
                            updatedAt: new Date().toISOString(),
                            autor: 'Grupo Sobrenatural',
                            lectura: Math.max(1, Math.ceil(blogForm.contenido.split(' ').length / 200)) + ' min',
                            pinned: !!blogForm.pinned,
                            anuncio: !!blogForm.anuncio,
                          }
                          await saveBlogPostFirestore(post)
                          getBlogPostsFirestore().then(setBlogPosts)
                          setBlogEditing(null)
                        } catch (err) {
                          const raw = String(err?.message || '')
                          setBlogSaveError(raw.includes('Cloudinary')
                            ? 'No se pudo subir la imagen de portada. Revisa la imagen e intenta de nuevo.'
                            : 'Error al guardar el artículo. Intenta de nuevo.')
                          console.error('[Admin] blog save error:', err)
                        } finally {
                          setBlogSaving(false)
                        }
                      }}>
                        {blogSaving ? '⏳ Guardando…' : (blogEditing === 'new' ? 'Publicar artículo' : 'Guardar cambios')}
                      </button>
                    </div>
                  </div>

                  {blogSaveError && <div className="blogx-error">⚠️ {blogSaveError}</div>}

                  <div className="blogx-grid">
                    {/* Columna principal */}
                    <div className="blogx-main">
                      <input className="blogx-title-input" value={blogForm.titulo} onChange={e => setBlogForm(f => ({...f, titulo: e.target.value}))} placeholder="Título del artículo" />

                      <div className="blogx-editor-head">
                        <div className="blogx-toolbar">
                          <button type="button" title="Negrita" onClick={() => insertMd('**','**','texto')}><b>B</b></button>
                          <button type="button" title="Cursiva" onClick={() => insertMd('*','*','texto')}><i>I</i></button>
                          <span className="blogx-tb-sep" />
                          <button type="button" title="Título" onClick={() => insertMd('\n## ','','Título')}>H2</button>
                          <button type="button" title="Subtítulo" onClick={() => insertMd('\n### ','','Subtítulo')}>H3</button>
                          <span className="blogx-tb-sep" />
                          <button type="button" title="Lista" onClick={() => insertMd('\n- ','','elemento')}>•</button>
                          <button type="button" title="Punto a favor" onClick={() => insertMd('\n✅ ','','punto a favor')}>✓</button>
                          <button type="button" title="Enlace" onClick={() => insertMd('[','](https://)','texto')}>🔗</button>
                          <button type="button" title="Video de YouTube" onClick={() => insertMd('\n[youtube:',']','VIDEO_ID')}>▶</button>
                        </div>
                        <div className="blogx-tabs">
                          <button type="button" className={!blogPreview ? 'active' : ''} onClick={() => setBlogPreview(false)}>✎ Editor</button>
                          <button type="button" className={blogPreview ? 'active' : ''} onClick={() => setBlogPreview(true)}>👁 Vista previa</button>
                        </div>
                      </div>

                      {!blogPreview ? (
                        <textarea ref={blogContentRef} className="blogx-content" value={blogForm.contenido}
                          onChange={e => setBlogForm(f => ({...f, contenido: e.target.value}))}
                          placeholder="Escribe el contenido del artículo aquí…" />
                      ) : (
                        <div className="blogx-preview blog-article-body">
                          {blogForm.contenido.trim() ? renderContent(blogForm.contenido) : <p style={{ color: '#9ca3af' }}>Nada que previsualizar todavía…</p>}
                        </div>
                      )}

                      <div className="blogx-foot">
                        <span><b>{blogForm.contenido.trim() ? blogForm.contenido.trim().split(/\s+/).length : 0}</b> palabras</span>
                        <span>~{Math.max(1, Math.ceil((blogForm.contenido.trim() ? blogForm.contenido.trim().split(/\s+/).length : 0) / 200))} min de lectura</span>
                        <span className="blogx-syntax">**negrita** · *cursiva* · ## Título · - Lista · [texto](url) · [youtube:ID]</span>
                      </div>

                      <label className="blogx-label">Resumen <span>(aparece en el listado del blog)</span></label>
                      <textarea className="blogx-input" rows={3} value={blogForm.resumen} onChange={e => setBlogForm(f => ({...f, resumen: e.target.value}))} placeholder="Un párrafo corto que invite a leer el artículo…" />
                    </div>

                    {/* Panel lateral */}
                    <aside className="blogx-side">
                      <div className="blogx-card">
                        <h4>Publicación</h4>
                        <label className="blogx-label">Categoría</label>
                        <select className="blogx-input" value={blogForm.categoria} onChange={e => setBlogForm(f => ({...f, categoria: e.target.value}))}>
                          {BLOG_CATS.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                        <label className="blogx-toggle">
                          <input type="checkbox" checked={!!blogForm.pinned} onChange={e => setBlogForm(f => ({...f, pinned: e.target.checked}))} />
                          <span><b>📌 Fijar arriba</b><small>Lo destaca al inicio del blog</small></span>
                        </label>
                        <label className="blogx-toggle">
                          <input type="checkbox" checked={!!blogForm.anuncio} onChange={e => setBlogForm(f => ({...f, anuncio: e.target.checked, categoria: e.target.checked ? 'Anuncio' : blogForm.categoria }))} />
                          <span><b>📢 Anuncio</b><small>Publica como anuncio oficial</small></span>
                        </label>
                      </div>

                      <div className="blogx-card">
                        <h4>Imagen de portada</h4>
                        {blogForm.imagen ? (
                          <div className="blogx-cover">
                            <img src={blogForm.imagen} alt="Portada" />
                            <button type="button" className="blogx-cover-remove" onClick={() => setBlogForm(f => ({...f, imagen: '' }))}>Quitar imagen</button>
                          </div>
                        ) : (
                          <label className="blogx-dropzone">
                            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.5-3.5a2 2 0 0 0-2.8 0L5 21"/></svg>
                            <b>Subir imagen</b>
                            <small>JPG o PNG · se sube a Cloudinary</small>
                            <input type="file" accept="image/*" style={{ display: 'none' }} onChange={async e => {
                              const file = e.target.files?.[0]
                              if (!file) return
                              const reader = new FileReader()
                              reader.onload = ev => {
                                const img = new Image()
                                img.onload = () => {
                                  const maxPx = 1200
                                  let { width, height } = img
                                  if (width > maxPx || height > maxPx) {
                                    if (width > height) { height = Math.round(height * maxPx / width); width = maxPx }
                                    else { width = Math.round(width * maxPx / height); height = maxPx }
                                  }
                                  const canvas = document.createElement('canvas')
                                  canvas.width = width; canvas.height = height
                                  canvas.getContext('2d').drawImage(img, 0, 0, width, height)
                                  setBlogForm(f => ({ ...f, imagen: canvas.toDataURL('image/jpeg', 0.82) }))
                                }
                                img.src = ev.target.result
                              }
                              reader.readAsDataURL(file)
                              e.target.value = ''
                            }} />
                          </label>
                        )}
                        <input className="blogx-input" style={{ marginTop: 8 }} value={blogForm.imagen.startsWith('data:') ? '' : blogForm.imagen} onChange={e => setBlogForm(f => ({...f, imagen: e.target.value}))} placeholder="…o pega una URL de imagen" />
                      </div>

                      <div className="blogx-card">
                        <h4>SEO · Vista en Google</h4>
                        <label className="blogx-label">Título SEO</label>
                        <input className="blogx-input" value={blogForm.seo_title} onChange={e => setBlogForm(f => ({...f, seo_title: e.target.value}))} placeholder={blogForm.titulo || 'Título para Google'} maxLength={70} />
                        <div className={'blogx-counter' + (((blogForm.seo_title || blogForm.titulo || '').length) > 60 ? ' over' : '')}>{(blogForm.seo_title || blogForm.titulo || '').length}/60</div>
                        <label className="blogx-label">Descripción SEO</label>
                        <textarea className="blogx-input" rows={3} value={blogForm.seo_desc} onChange={e => setBlogForm(f => ({...f, seo_desc: e.target.value}))} placeholder={blogForm.resumen || 'Descripción para Google'} maxLength={170} />
                        <div className={'blogx-counter' + (((blogForm.seo_desc || blogForm.resumen || '').length) > 155 ? ' over' : '')}>{(blogForm.seo_desc || blogForm.resumen || '').length}/155</div>
                        <div className="blogx-serp">
                          <span className="blogx-serp-url">sobrenaturalinmobiliaria.com › blog</span>
                          <span className="blogx-serp-title">{blogForm.seo_title || blogForm.titulo || 'Título del artículo'}</span>
                          <span className="blogx-serp-desc">{blogForm.seo_desc || blogForm.resumen || 'Aquí aparecerá la descripción de tu artículo en los resultados de búsqueda de Google.'}</span>
                        </div>
                      </div>
                    </aside>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ══ TAB: USUARIOS ══ */}
          {tab === 'users' && (
            <div className="admin-users-wrap">
              <div className="admin-section-header">
                <h2>Usuarios registrados <span>({users.length})</span></h2>
              </div>
              {users.length === 0 ? (
                <div className="admin-empty">No hay usuarios registrados todavía.</div>
              ) : (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Nombre</th>
                        <th>Correo</th>
                        <th>Inmuebles</th>
                        <th>Rol</th>
                        <th>Registro</th>
                        <th>Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((u, i) => {
                        const uListings = (userListings || []).filter(l => l.userId === u.id)
                        return (
                          <tr key={u.id}>
                            <td>{i + 1}</td>
                            <td><b>{u.name}</b></td>
                            <td>{u.email}</td>
                            <td>
                              <span className={'admin-count-badge' + (uListings.length > 0 ? ' has' : '')}>
                                {uListings.length} publicacion{uListings.length !== 1 ? 'es' : ''}
                              </span>
                            </td>
                            <td>
                              <select
                                className="admin-role-select"
                                value={u.rol || 'usuario'}
                                onChange={e => {
                                  const newRol = e.target.value
                                  if (newRol === 'admin') {
                                    const ok = window.confirm(
                                      '⚠️ ATENCIÓN — ACCIÓN CRÍTICA\n\n' +
                                      'Estás a punto de otorgar permisos de ADMINISTRADOR a:\n' +
                                      '"' + u.name + '" (' + u.email + ')\n\n' +
                                      'Un administrador tiene CONTROL TOTAL sobre la plataforma:\n' +
                                      '• Ver y gestionar todos los inmuebles\n' +
                                      '• Aprobar, rechazar y eliminar publicaciones\n' +
                                      '• Gestionar todos los usuarios y sus roles\n' +
                                      '• Acceder a leads, estadísticas y notificaciones\n\n' +
                                      '¿Confirmas que deseas dar acceso de administrador a este usuario?'
                                    )
                                    if (!ok) return
                                  }
                                  onUpdateUserRole && onUpdateUserRole(u.id, newRol)
                                }}
                              >
                                <option value="usuario">👤 Usuario</option>
                                <option value="aliado">🤝 Aliado — puede importar de Wasi</option>
                                <option value="admin">🔐 Admin — control total</option>
                              </select>
                            </td>
                            <td>{u.id ? new Date(u.id).toLocaleDateString('es-CO') : '—'}</td>
                            <td>
                              <button
                                className="btn"
                                style={{ background: '#fef2f2', color: '#ef4444', border: '1px solid #fca5a5', fontSize: '0.78rem', padding: '4px 10px' }}
                                onClick={() => onDeleteUser && window.confirm('¿Eliminar usuario?') && onDeleteUser(u.id)}
                              >Eliminar</button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ══ TAB: INMUEBLES ══ */}
          {tab === 'listings' && (
            <div className="admin-listings-wrap">

              {/* Toolbar */}
              <div className="admin-listings-toolbar">
                <div className="admin-search-wrap">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
                  </svg>
                  <input
                    type="text" value={search} onChange={e => setSearch(e.target.value)}
                    placeholder="Buscar por título, zona, tipo…"
                    className="admin-search-input"
                  />
                </div>
                <div className="admin-filter-chips">
                  {[
                    { key: 'all',       label: `Todos (${stats.total})` },
                    { key: 'pendiente', label: `⏳ Pendientes (${pendingCount})`, highlight: pendingCount > 0 },
                    { key: 'venta',     label: `Venta (${stats.venta})` },
                    { key: 'arriendo',  label: `Arriendo (${stats.arriendo})` },
                    { key: 'user',      label: `Propietarios (${stats.user})` },
                    { key: 'wasi',      label: `Wasi (${allListings.filter(l=>l._source==='wasi').length})` },
                    { key: 'hidden',    label: `Ocultos (${stats.hidden})` },
                  ].map(f => (
                    <button
                      key={f.key}
                      className={'admin-chip' + (filter === f.key ? ' active' : '') + (f.highlight ? ' highlight' : '')}
                      onClick={() => setFilter(f.key)}
                    >{f.label}</button>
                  ))}
                </div>
              </div>

              <p className="admin-results-count">{filtered.length} inmueble{filtered.length !== 1 ? 's' : ''} encontrado{filtered.length !== 1 ? 's' : ''}</p>

              {/* Paginación */}
              {filtered.length > ADMIN_PAGE_SIZE && (
                <div className="admin-pagination">
                  <button className="admin-pg-btn" disabled={adminPage === 1} onClick={() => setAdminPage(p => p - 1)}>‹ Anterior</button>
                  <span className="admin-pg-info">
                    {((adminPage - 1) * ADMIN_PAGE_SIZE) + 1}–{Math.min(adminPage * ADMIN_PAGE_SIZE, filtered.length)} de {filtered.length}
                  </span>
                  <button className="admin-pg-btn" disabled={adminPage * ADMIN_PAGE_SIZE >= filtered.length} onClick={() => setAdminPage(p => p + 1)}>Siguiente ›</button>
                </div>
              )}

              {/* Listings list */}
              <div className="admin-list">
                {filtered.slice((adminPage - 1) * ADMIN_PAGE_SIZE, adminPage * ADMIN_PAGE_SIZE).map(listing => {
                  const isHidden  = hiddenIds.includes(listing.id)
                  const isEditing = editing === listing.id
                  const isUser    = listing._source === 'user'

                  return (
                    <div key={listing.id} className={'admin-listing-row' + (isHidden ? ' hidden-row' : '')}>
                      {/* Thumbnail */}
                      <div className="admin-listing-img">
                        {listing.image ? (
                          <img src={listing.image} alt={listing.title} />
                        ) : (
                          <div className="admin-listing-img-placeholder">🏠</div>
                        )}
                        <span className={'tag admin-listing-tag ' + (listing.tagClass || '')}>{listing.tag}</span>
                        {isUser && <span className="admin-source-badge user">Usuario</span>}
                        {!isUser && <span className="admin-source-badge wasi">Wasi</span>}
                      </div>

                      {/* Info or Edit form */}
                      <div className="admin-listing-info">
                        {isEditing ? (
                          <div className="admin-edit-form">
                            <div className="admin-edit-row">
                              <div className="admin-edit-field">
                                <label>Título</label>
                                <input value={editForm.titulo} onChange={ef('titulo')} />
                              </div>
                              <div className="admin-edit-field">
                                <label>Precio</label>
                                <input value={editForm.price} onChange={ef('price')} />
                              </div>
                            </div>
                            <div className="admin-edit-row">
                              <div className="admin-edit-field">
                                <label>Zona</label>
                                <input value={editForm.zone} onChange={ef('zone')} />
                              </div>
                              <div className="admin-edit-field">
                                <label>Tipo</label>
                                <input value={editForm.type} onChange={ef('type')} />
                              </div>
                            </div>
                            <div className="admin-edit-row">
                              <div className="admin-edit-field">
                                <label>Operación</label>
                                <select value={editForm.negocio} onChange={ef('negocio')}>
                                  <option value="venta">Venta</option>
                                  <option value="arriendo">Arriendo</option>
                                </select>
                              </div>
                              <div className="admin-edit-field">
                                <label>Estrato</label>
                                <input value={editForm.estrato} onChange={ef('estrato')} placeholder="1-6" />
                              </div>
                            </div>
                            <div className="admin-edit-row">
                              <div className="admin-edit-field">
                                <label>Habitaciones</label>
                                <input type="number" value={editForm.habitaciones} onChange={ef('habitaciones')} min="0" />
                              </div>
                              <div className="admin-edit-field">
                                <label>Baños</label>
                                <input type="number" value={editForm.banos} onChange={ef('banos')} min="0" />
                              </div>
                              <div className="admin-edit-field">
                                <label>Garajes</label>
                                <input type="number" value={editForm.garajes} onChange={ef('garajes')} min="0" />
                              </div>
                              <div className="admin-edit-field">
                                <label>Área (m²)</label>
                                <input type="number" value={editForm.area} onChange={ef('area')} min="0" />
                              </div>
                            </div>
                            <div className="admin-edit-row">
                              <div className="admin-edit-field" style={{ width: '100%' }}>
                                <label>Descripción</label>
                                <textarea rows={4} value={editForm.descripcion} onChange={ef('descripcion')} style={{ width:'100%', resize:'vertical', padding:'8px', borderRadius:'6px', border:'1px solid #ddd', fontSize:'13px' }} />
                              </div>
                            </div>
                            <div className="admin-edit-row">
                              <div className="admin-edit-field">
                                <label>Tag (etiqueta)</label>
                                <input value={editForm.tag} onChange={ef('tag')} />
                              </div>
                              <div className="admin-edit-field">
                                <label>Color tag (rent / featured / vacío)</label>
                                <select value={editForm.tagClass} onChange={ef('tagClass')}>
                                  <option value="">Rojo (venta)</option>
                                  <option value="rent">Verde (arriendo)</option>
                                  <option value="featured">Dorado (destacado)</option>
                                </select>
                              </div>
                            </div>
                            <div className="admin-edit-row">
                              <div className="admin-edit-field" style={{ width: '100%' }}>
                                <label>Etiquetas (separadas por coma)</label>
                                <input
                                  value={(editForm.tags || []).join(', ')}
                                  onChange={e => setEditForm(f => ({ ...f, tags: e.target.value.split(',').map(t => t.trim()).filter(Boolean) }))}
                                  placeholder="Ej: Nuevo, Oportunidad, Vista al mar"
                                />
                              </div>
                            </div>
                            {/* Amenidades */}
                            <div className="admin-edit-row">
                              <div className="admin-edit-field" style={{ width: '100%' }}>
                                <label style={{ fontWeight: '700', marginBottom: '8px', display: 'block' }}>Amenidades y características</label>
                                {['Áreas comunes', 'Edificio', 'Unidad'].map(group => (
                                  <div key={group} style={{ marginBottom: '8px' }}>
                                    <div style={{ fontSize: '11px', fontWeight: '700', color: '#666', textTransform: 'uppercase', letterSpacing: '.04em', marginBottom: '6px' }}>{group}</div>
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                      {AMENITIES_LIST.filter(a => a.group === group).map(a => {
                                        const checked = (editForm.amenidades || []).includes(a.key)
                                        return (
                                          <label key={a.key} style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '13px', cursor: 'pointer', background: checked ? '#e8f5e9' : '#f5f5f5', padding: '4px 10px', borderRadius: '6px', border: checked ? '1px solid #66bb6a' : '1px solid #ddd' }}>
                                            <input type="checkbox" checked={checked} onChange={() => setEditForm(f => ({ ...f, amenidades: checked ? (f.amenidades||[]).filter(k => k !== a.key) : [...(f.amenidades||[]), a.key] }))} />
                                            {a.label}
                                          </label>
                                        )
                                      })}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                            {/* Photo management */}
                            <div className="admin-photo-edit">
                              <label style={{ fontWeight: '700', display: 'block', marginBottom: '8px' }}>
                                Fotos ({(editForm.photos || []).length})
                              </label>
                              <div className="admin-photo-grid">
                                {(editForm.photos || []).map((ph, pi) => (
                                  <div key={pi} className="admin-photo-item">
                                    <img src={ph} alt={`Foto ${pi+1}`} />
                                    <button
                                      type="button"
                                      className="admin-photo-del"
                                      onClick={() => setEditForm(f => ({ ...f, photos: f.photos.filter((_, i) => i !== pi) }))}
                                      title="Eliminar foto"
                                    >×</button>
                                  </div>
                                ))}
                              </div>
                              {(editForm.photos || []).length > 0 && (
                                <button type="button" className="btn" style={{ fontSize: '0.8rem', background: '#fef2f2', color: '#ef4444', border: '1px solid #fca5a5', marginTop: '8px' }}
                                  onClick={() => { if (window.confirm('¿Eliminar TODAS las fotos?')) setEditForm(f => ({ ...f, photos: [] })) }}>
                                  Eliminar todas las fotos
                                </button>
                              )}
                              <div style={{ marginTop: '12px', display: 'flex', gap: '8px' }}>
                                <input
                                  className="admin-input"
                                  style={{ flex: 1, fontSize: '0.85rem' }}
                                  placeholder="URL de nueva foto..."
                                  value={photoUrlDraft}
                                  onChange={e => setPhotoUrlDraft(e.target.value)}
                                />
                                <button type="button" className="btn btn-outline" style={{ fontSize: '0.85rem', whiteSpace: 'nowrap' }}
                                  onClick={() => {
                                    const url = photoUrlDraft.trim()
                                    if (url) {
                                      setEditForm(f => ({ ...f, photos: [...(f.photos || []), url] }))
                                      setPhotoUrlDraft('')
                                    }
                                  }}>
                                  + Agregar
                                </button>
                              </div>
                              <div style={{ marginTop: '10px' }}>
                                <label className="btn btn-outline" style={{ cursor: 'pointer', fontSize: '0.82rem' }}>
                                  Importar fotos desde computador
                                  <input
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    style={{ display: 'none' }}
                                    onChange={async (e) => {
                                      await addPhotosFromFiles(e.target.files)
                                      e.target.value = ''
                                    }}
                                  />
                                </label>
                              </div>
                            </div>
                            <div className="admin-edit-actions">
                              <button className="btn btn-primary" onClick={saveEdit}>Guardar cambios</button>
                              <button className="btn btn-outline" onClick={() => setEditing(null)}>Cancelar</button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="admin-listing-title">{listing.title || listing.titulo}</div>
                            {listing.codigo_interno && (
                              <span className="admin-listing-code">#{listing.codigo_interno}</span>
                            )}
                            {listing.codigo_importacion && (
                              <span className="admin-listing-code imp" title="Código de importación / plataforma externa">
                                🔗 {listing.codigo_importacion}
                              </span>
                            )}
                            {!listing.codigo_interno && listing.codigo && (
                              <span className="admin-listing-code wasi">Wasi #{listing.codigo}</span>
                            )}
                            <div className="admin-listing-meta">
                              <span className="admin-meta-price">{listing.price} {listing.currency}</span>
                              <span className="admin-meta-sep">·</span>
                              <span>{listing.type}</span>
                              <span className="admin-meta-sep">·</span>
                              <span>{listing.zone}</span>
                            </div>
                            <div className="admin-listing-specs">
                              {(listing.specs || []).slice(0, 4).map((s, i) => (
                                <span key={i}>{s.value} {s.label}</span>
                              ))}
                              {listing.photos?.length > 0 && (
                                <span className="admin-photo-count">📷 {listing.photos.length} foto{listing.photos.length !== 1 ? 's' : ''}</span>
                              )}
                            </div>
                            {isHidden && <div className="admin-hidden-label">🚫 Oculto del portal</div>}
                            {listing.doc_autorizacion && (
                              <div className="admin-auth-doc-actions">
                                <button className="admin-action-btn show" onClick={() => setAuthPreview(listing.doc_autorizacion)}>
                                  Ver autorización
                                </button>
                                <button className="admin-action-btn" style={{ background: '#e8f5e9', color: '#1b5e20', border: '1px solid #a5d6a7' }} onClick={() => handleDownloadAuthDoc(listing)}>
                                  📄 Descargar documento firmado
                                </button>
                                <button className="admin-action-btn" onClick={() => handleDownloadListing(listing)}>
                                  📦 Descargar ZIP completo
                                </button>
                              </div>
                            )}
                          </>
                        )}
                      </div>

                      {/* Actions */}
                      {!isEditing && (
                        <div className="admin-listing-actions">
                          <button
                            className="admin-action-btn edit"
                            onClick={() => startEdit(listing)}
                            title="Editar"
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                            Editar
                          </button>
                          {isUser && (
                            <div className="admin-workflow-row">
                              {listing.estado === 'pendiente' && (
                                <>
                                  <button className="admin-action-btn show" onClick={() => onApproveListing && onApproveListing(listing.id)}>
                                    Aprobar
                                  </button>
                                  <button className="admin-action-btn danger" onClick={() => onRejectListing && onRejectListing(listing.id)}>
                                    Rechazar
                                  </button>
                                </>
                              )}
                              {listing.estado === 'aprobado' && <span className="admin-workflow-badge aprobado">Aprobado</span>}
                              {listing.estado === 'rechazado' && <span className="admin-workflow-badge rechazado">Rechazado</span>}
                              <label className="admin-dest-toggle" title="Aparece primero en la grilla de propiedades">
                                <input
                                  type="checkbox"
                                  checked={!!listing.destacado}
                                  onChange={e => onSetDestacado && onSetDestacado(listing.id, 'destacado', e.target.checked)}
                                />
                                🏆 Destacado
                              </label>
                              <label className="admin-dest-toggle admin-dest-vip" title="Aparece en la sección VIP del home y primero en todo">
                                <input
                                  type="checkbox"
                                  checked={!!listing.destacado_vip}
                                  onChange={e => {
                                    onSetDestacado && onSetDestacado(listing.id, 'destacado_vip', e.target.checked)
                                    if (e.target.checked) onSetDestacado && onSetDestacado(listing.id, 'destacado', true)
                                  }}
                                />
                                ⭐ VIP (Home)
                              </label>
                            </div>
                          )}
                          {isUser && (
                            <button
                              className="admin-action-btn"
                              onClick={() => handleDownloadListing(listing)}
                              title="Descargar datos e imagenes"
                            >
                              Descargar
                            </button>
                          )}
                          <button
                            className={'admin-action-btn ' + (isHidden ? 'show' : 'hide')}
                            onClick={() => onToggleHide(listing.id)}
                            title={isHidden ? 'Mostrar en portal' : 'Ocultar del portal'}
                          >
                            {isHidden ? (
                              <>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                                Mostrar
                              </>
                            ) : (
                              <>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                                Ocultar
                              </>
                            )}
                          </button>
                          {(isUser || confirm === listing.id) && (
                            confirm === listing.id ? (
                              <div className="admin-confirm-delete">
                                <span>¿Eliminar?</span>
                                <button className="admin-action-btn danger" onClick={() => { onDeleteListing(listing.id); setConfirm(null) }}>Sí, eliminar</button>
                                <button className="admin-action-btn" onClick={() => setConfirm(null)}>No</button>
                              </div>
                            ) : (
                              <button
                                className="admin-action-btn danger"
                                onClick={() => setConfirm(listing.id)}
                                title="Eliminar"
                              >
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
                                Eliminar
                              </button>
                            )
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
                {filtered.length === 0 && (
                  <div className="admin-empty">No se encontraron inmuebles con estos filtros.</div>
                )}
              </div>
            </div>
          )}

        </div>
      </div>

      {authPreview && (
        <div className="photo-lightbox" onClick={() => setAuthPreview(null)}>
          <div className="auth-admin-preview" onClick={e => e.stopPropagation()}>
            <button className="photo-lb-close" onClick={() => setAuthPreview(null)}>✕</button>
            <h3>Autorización de comercialización</h3>
            <p><b>Firmante:</b> {authPreview.firmante || 'N/D'} · <b>CC:</b> {authPreview.cc || 'N/D'}</p>
            <p><b>Correo:</b> {authPreview.email || 'N/D'} · <b>Teléfono:</b> {authPreview.telefono || 'N/D'}</p>
            <div className="auth-admin-preview-grid">
              {authPreview.firma && <div><small>Firma</small><img src={authPreview.firma} alt="Firma" /></div>}
              {authPreview.huella && <div><small>Huella</small><img src={authPreview.huella} alt="Huella" /></div>}
              {authPreview.selfie && <div><small>Selfie verificación</small><img src={authPreview.selfie} alt="Selfie verificacion" /></div>}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
