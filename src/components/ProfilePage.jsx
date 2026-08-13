import { useState, useEffect } from 'react'
import { updateUserProfile } from '../services/authService.js'
import { resetPassword } from '../services/authService.js'
import { subscribeFavoriteDocs, removeFavorite } from '../services/favoritesService.js'
import { normalizeCode } from '../utils/normalizeCode.js'
import { propertyUrl } from '../utils/slugify.js'
import { ADMIN_EMAIL } from '../utils/notify.js'

const STATUS_LABEL = {
  aprobado:  { label: 'Aprobado · Visible',         color: '#166534', bg: '#f0fdf4' },
  rechazado: { label: 'Rechazado',                  color: '#991b1b', bg: '#fef2f2' },
  pendiente: { label: 'Pendiente de aprobación',    color: '#92400e', bg: '#fffbeb' },
}

export default function ProfilePage({ user, onLogout, onResetPassword, userListings = [], setPage, onUserUpdate }) {
  // ── Estado local de visualización (se actualiza al guardar sin esperar re-auth) ─
  const [displayName,  setDisplayName]  = useState(user?.name  || '')
  const [displayPhone, setDisplayPhone] = useState(user?.phone || '')

  // ── Editar perfil ────────────────────────────────────────────────────────────
  const [editing, setEditing]   = useState(false)
  const [name, setName]         = useState(user?.name || '')
  const [phone, setPhone]       = useState(user?.phone || '')
  const [saving, setSaving]     = useState(false)
  const [saveMsg, setSaveMsg]   = useState('')
  const [saveErr, setSaveErr]   = useState('')

  // ── Cambiar contraseña ───────────────────────────────────────────────────────
  const [resetSent, setResetSent]     = useState(false)
  const [resetErr,  setResetErr]      = useState('')
  const [resetLoading, setResetLoading] = useState(false)

  const myListings = userListings.filter(l => l.userId === user?.id)
  const firstName  = (displayName || user?.email?.split('@')[0] || 'Usuario').split(' ')[0]
  // Solo el administrador ve el acceso al panel (entrada discreta, no en el header público)
  const isAdmin = user?.rol === 'admin' || user?.email === ADMIN_EMAIL

  const handleSave = async (e) => {
    e.preventDefault()
    if (!name.trim()) { setSaveErr('El nombre no puede estar vacío.'); return }
    setSaveErr('')
    setSaving(true)
    const result = await updateUserProfile(user.id, { name: name.trim(), phone: phone.trim() })
    setSaving(false)
    if (result?.error) {
      setSaveErr(result.error)
    } else {
      // Actualizar la vista inmediatamente sin esperar re-autenticación de Firebase
      setDisplayName(name.trim())
      setDisplayPhone(phone.trim())
      setSaveMsg('¡Perfil actualizado correctamente!')
      setEditing(false)
      setTimeout(() => setSaveMsg(''), 4000)
      // Propagar cambios al estado global (App.jsx) para actualizar el header
      onUserUpdate?.({ name: name.trim(), phone: phone.trim() })
    }
  }

  // ── Favoritos ────────────────────────────────────────────────────────────────
  const [favDocs,     setFavDocs]     = useState([])
  const [favRemoving, setFavRemoving] = useState(null)

  useEffect(() => {
    if (!user?.id) { setFavDocs([]); return }
    // subscribeFavoriteDocs devuelve documentos completos con metadata guardada
    return subscribeFavoriteDocs(user.id, setFavDocs)
  }, [user?.id])

  const handleRemoveFav = async (propId) => {
    setFavRemoving(propId)
    await removeFavorite(user.id, propId)
    setFavRemoving(null)
  }

  const handleCancelEdit = () => {
    setEditing(false)
    setName(displayName)      // restaurar con el valor actual (ya puede haber cambiado)
    setPhone(displayPhone)
    setSaveErr('')
  }

  const handlePasswordReset = async () => {
    setResetErr('')
    setResetSent(false)
    setResetLoading(true)
    const result = await (onResetPassword ? onResetPassword(user.email) : resetPassword(user.email))
    setResetLoading(false)
    if (result?.success) {
      setResetSent(true)
    } else {
      setResetErr(result?.error || 'No se pudo enviar el enlace.')
    }
  }

  return (
    <div className="profile-page">
      <div className="profile-hero">
        <div className="container">
          <div className="profile-hero-inner">
            <div className="profile-avatar">
              {firstName.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="profile-name">{displayName || firstName}</h1>
              <p className="profile-email">{user?.email}</p>
            </div>
            <div className="profile-hero-actions">
              {isAdmin && (
                <button
                  className="btn btn-primary profile-admin-btn"
                  onClick={() => setPage && setPage('admin')}
                  title="Panel de administración"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                  </svg>
                  Panel de administración
                </button>
              )}
              <button className="btn btn-outline profile-logout-btn" onClick={onLogout}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                  <polyline points="16 17 21 12 16 7"/>
                  <line x1="21" y1="12" x2="9" y2="12"/>
                </svg>
                Cerrar sesión
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="container profile-body">
        <div className="profile-grid">

          {/* ── Datos personales ── */}
          <div className="profile-card">
            <div className="profile-card-head">
              <h2>Datos personales</h2>
              {!editing && (
                <button className="btn btn-outline profile-edit-btn" onClick={() => { setEditing(true); setSaveMsg(''); setSaveErr('') }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                  </svg>
                  Editar
                </button>
              )}
            </div>

            {saveMsg && <p className="sell-success-msg" style={{ marginBottom: 16 }}>✅ {saveMsg}</p>}

            {editing ? (
              <form onSubmit={handleSave} className="profile-form">
                <div className="sell-field">
                  <label>Nombre completo <span style={{ color: '#D92228' }}>*</span></label>
                  <input
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Tu nombre completo"
                    required
                    autoFocus
                  />
                </div>
                <div className="sell-field">
                  <label>Correo electrónico</label>
                  <input type="email" value={user?.email || ''} disabled style={{ opacity: 0.6, cursor: 'not-allowed' }} />
                  <small style={{ color: '#6b7a8d' }}>El correo no se puede cambiar</small>
                </div>
                <div className="sell-field">
                  <label>Teléfono / WhatsApp</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="+57 300 000 0000"
                  />
                </div>
                {saveErr && <p className="sell-error-msg">⚠️ {saveErr}</p>}
                <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                  <button type="submit" className="btn btn-primary" disabled={saving} aria-busy={saving}>
                    {saving ? <><span className="sell-btn-spinner" /> Guardando…</> : 'Guardar cambios'}
                  </button>
                  <button type="button" className="btn btn-outline" onClick={handleCancelEdit}>
                    Cancelar
                  </button>
                </div>
              </form>
            ) : (
              <div className="profile-info-list">
                <div className="profile-info-row">
                  <span className="profile-info-label">Nombre</span>
                  <span className="profile-info-value">{displayName || <em style={{ color: '#999' }}>Sin nombre</em>}</span>
                </div>
                <div className="profile-info-row">
                  <span className="profile-info-label">Correo</span>
                  <span className="profile-info-value">{user?.email}</span>
                </div>
                <div className="profile-info-row">
                  <span className="profile-info-label">Teléfono</span>
                  <span className="profile-info-value">{displayPhone || <em style={{ color: '#999' }}>Sin teléfono</em>}</span>
                </div>
                <div className="profile-info-row">
                  <span className="profile-info-label">Rol</span>
                  <span className="profile-info-value" style={{ textTransform: 'capitalize' }}>{user?.rol || 'usuario'}</span>
                </div>
              </div>
            )}
          </div>

          {/* ── Seguridad ── */}
          <div className="profile-card">
            <div className="profile-card-head">
              <h2>Seguridad</h2>
            </div>
            <p style={{ color: '#6b7a8d', fontSize: 14, marginBottom: 16 }}>
              Te enviaremos un enlace a <strong>{user?.email}</strong> para que puedas cambiar tu contraseña de forma segura.
            </p>
            {resetSent && (
              <p className="sell-success-msg" style={{ marginBottom: 12 }}>
                ✅ Enlace enviado. Revisa tu bandeja de Gmail (incluyendo spam).
              </p>
            )}
            {resetErr && <p className="sell-error-msg" style={{ marginBottom: 12 }}>⚠️ {resetErr}</p>}
            <button
              className="btn btn-outline"
              onClick={handlePasswordReset}
              disabled={resetLoading || resetSent}
              aria-busy={resetLoading}
            >
              {resetLoading
                ? <><span className="sell-btn-spinner" style={{ borderTopColor: 'var(--primary)', borderColor: 'rgba(0,0,0,.15)' }} /> Enviando…</>
                : resetSent ? '✓ Enlace enviado'
                : 'Cambiar contraseña'}
            </button>
          </div>

        </div>

        {/* ── Mis publicaciones ── */}
        <div className="profile-listings-section">
          <div className="profile-section-head">
            <h2>Mis publicaciones <span className="profile-count">{myListings.length}</span></h2>
            <button className="btn btn-primary" onClick={() => setPage && setPage('sell')}>
              + Nueva publicación
            </button>
          </div>

          {myListings.length === 0 ? (
            <div className="sell-empty-state">
              <div className="sell-empty-icon">🏠</div>
              <h3>Aún no has publicado ningún inmueble</h3>
              <p>Publica tu primera propiedad y empieza a recibir interesados.</p>
              <button className="btn btn-primary" onClick={() => setPage && setPage('sell')}>
                Publicar mi primer inmueble
              </button>
            </div>
          ) : (
            <div className="profile-listings-grid">
              {myListings.map(l => {
                const st = STATUS_LABEL[l.estado] || STATUS_LABEL.pendiente
                return (
                  <div key={l.id} className="profile-listing-card">
                    {(l.image || (l.photos || [])[0]) && (
                      <div
                        className="profile-listing-img"
                        style={{ backgroundImage: `url('${l.image || l.photos?.[0] || ''}')` }}
                      />
                    )}
                    <div className="profile-listing-body">
                      <div className="profile-listing-meta">
                        <span className={'tag ' + (l.tagClass || '')}>{l.tag || (l.negocio === 'arriendo' ? 'Arriendo' : 'En venta')}</span>
                        <span className="profile-listing-type">{l.tipo || l.type}</span>
                      </div>
                      <div className="profile-listing-title">{l.titulo || l.title}</div>
                      <div className="profile-listing-price">{l.price} <small>{l.currency}</small></div>
                      <div className="profile-listing-zone">📍 {l.zone || l.zona}</div>
                      <div
                        className="profile-listing-status"
                        style={{ color: st.color, background: st.bg }}
                      >
                        <span className="profile-status-dot" style={{ background: st.color }} />
                        {st.label}
                      </div>
                      <div className="profile-listing-code">Código: {l.codigo_interno || l.codigo || l.id}</div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* ── Mis Favoritos ── */}
        <div className="profile-listings-section" style={{ marginTop: 40 }}>
          <div className="profile-section-head">
            <h2>❤️ Mis favoritos <span className="profile-count">{favDocs.length}</span></h2>
          </div>

          {favDocs.length === 0 ? (
            <div className="sell-empty-state">
              <div className="sell-empty-icon">🤍</div>
              <h3>Aún no tienes favoritos guardados</h3>
              <p>Pulsa el corazón ♡ en cualquier propiedad para guardarla aquí.</p>
              <button className="btn btn-outline" onClick={() => setPage && setPage('buy')}>
                Explorar propiedades
              </button>
            </div>
          ) : (
            <div className="profile-fav-grid">
              {favDocs.map(fav => (
                <div key={fav.id} className="profile-fav-card">
                  {fav.image ? (
                    <div className="profile-fav-img" style={{ backgroundImage: `url('${fav.image}')` }} />
                  ) : (
                    <div className="profile-fav-img profile-fav-no-img">🏠</div>
                  )}
                  <div className="profile-fav-body">
                    <div className="profile-fav-price">{fav.price} <small>{fav.currency}</small></div>
                    <div className="profile-fav-title">{fav.title || fav.tipo || 'Inmueble'}</div>
                    <div className="profile-fav-zone">📍 {fav.zone || 'Santa Marta'}</div>
                    <div className="profile-fav-code">Cód. #{normalizeCode(fav.codigo)}</div>
                  </div>
                  <div className="profile-fav-actions">
                    <a
                      href={propertyUrl(fav)}
                      rel="noopener noreferrer"
                      className="btn btn-outline profile-fav-view"
                    >
                      Ver inmueble
                    </a>
                    <button
                      className="profile-fav-remove"
                      onClick={() => handleRemoveFav(fav.id)}
                      disabled={favRemoving === fav.id}
                      aria-label="Quitar de favoritos"
                    >
                      {favRemoving === fav.id ? '…' : '✕'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  )
}
