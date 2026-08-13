// ════════════════════════════════════════════════════════════════════════════
//  NOTIFY.JS — Utilidades de notificación y datos (leads, stats, notificaciones)
//  Usa localStorage — sin backend requerido
//  Para activar correos: registrarse en emailjs.com, reemplazar IDs abajo
// ════════════════════════════════════════════════════════════════════════════

// ── Configuración ─────────────────────────────────────────────────────────────
export const WA_NUMBER      = '573004994252'
export const ADMIN_EMAIL    = import.meta.env.VITE_ADMIN_EMAIL || 'inmobiliariasobrenatural@gmail.com'

// EmailJS — obtener en emailjs.com (gratis hasta 200 emails/mes)
const EMAILJS_SERVICE_ID  = import.meta.env.VITE_EMAILJS_SERVICE_ID  || ''
const EMAILJS_TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID || ''
const EMAILJS_PUBLIC_KEY  = import.meta.env.VITE_EMAILJS_PUBLIC_KEY  || ''
let emailjsPromise = null

function loadEmailJS() {
  if (!emailjsPromise) {
    emailjsPromise = import('@emailjs/browser').then((mod) => mod.default || mod)
  }
  return emailjsPromise
}

// ── WhatsApp ──────────────────────────────────────────────────────────────────
export function notifyWhatsApp(type, data = {}) {
  let msg = ''

  if (type === 'lead') {
    // Redactado en primera persona: el visitante envía este mensaje a la empresa.
    msg =
      `Hola, soy *${data.name || 'un interesado'}* 👋\n\n` +
      `Estoy interesado(a) en: ${data.propertyTitle || 'un inmueble'}\n` +
      (data.phone ? `📞 Mi teléfono: ${data.phone}\n` : '') +
      (data.email ? `✉️ Mi correo: ${data.email}\n` : '') +
      (data.msg   ? `\n💬 ${data.msg}`               : '')
  } else if (type === 'listing') {
    msg =
      `🏠 *Nuevo inmueble publicado!*\n\n` +
      `📋 Título: ${data.title || data.titulo || '—'}\n` +
      `💰 Precio: ${data.price || '—'}\n` +
      `📍 Zona: ${data.zone || data.zona || '—'}\n` +
      `👤 Por: ${data.userName || 'Usuario'}`
  } else if (type === 'aliado') {
    msg =
      `🤝 *Nuevo inmueble de aliado!*\n\n` +
      `📋 Título: ${data.title || '—'}\n` +
      `💰 Precio: ${data.price || '—'}\n` +
      `📍 Zona: ${data.zone || '—'}\n` +
      `🔗 Fuente: ${data.wasiUrl || 'Wasi'}`
  }

  if (!msg) return
  window.open(`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`, '_blank')
}

// ── EmailJS ───────────────────────────────────────────────────────────────────
export async function notifyEmail(type, data = {}) {
  // Verificar que EmailJS esté cargado y configurado
  if (
    EMAILJS_SERVICE_ID  === 'YOUR_SERVICE_ID' ||
    EMAILJS_TEMPLATE_ID === 'YOUR_TEMPLATE_ID' ||
    EMAILJS_PUBLIC_KEY  === 'YOUR_PUBLIC_KEY'
  ) {
    // EmailJS no configurado — modo silencioso
    return { ok: false, reason: 'EmailJS no configurado' }
  }

  let subject = ''
  let body    = ''

  if (type === 'lead') {
    subject = `🔔 Nuevo lead — ${data.propertyTitle}`
    body    = emailLeadTemplate(data)
  } else if (type === 'listing') {
    subject = `🏠 Nuevo inmueble — ${data.title || data.titulo}`
    body    = emailListingTemplate(data)
  } else if (type === 'aliado') {
    subject = `🤝 Inmueble de aliado — ${data.title}`
    body    = emailListingTemplate({ ...data, badge: 'Aliado' })
  }

  try {
    const emailjs = await loadEmailJS()
    await emailjs.send(
      EMAILJS_SERVICE_ID,
      EMAILJS_TEMPLATE_ID,
      { subject, body, to_email: ADMIN_EMAIL },
      EMAILJS_PUBLIC_KEY
    )
    return { ok: true }
  } catch (err) {
    return { ok: false, reason: err?.text || 'Error de envío' }
  }
}

// ── Leads (Firestore) ────────────────────────────────────────────────────────
export async function saveLead(lead) {
  try {
    const { saveLeadFirestore } = await import('../services/leadsService.js')
    return saveLeadFirestore(lead)
  } catch { return null }
}

export async function getLeads() {
  try {
    const { getLeadsFirestore } = await import('../services/leadsService.js')
    return getLeadsFirestore()
  } catch { return [] }
}

export async function updateLeadStatus(id, status) {
  try {
    const { updateLeadStatusFirestore } = await import('../services/leadsService.js')
    return updateLeadStatusFirestore(id, status)
  } catch {}
}

/** Conteo sincrónico desde caché local (inicialmente 0 hasta que se llame prefetchLeadCounts) */
const _leadCache = new Map()
export function getLeadCount(propertyId) { return _leadCache.get(String(propertyId)) ?? 0 }

/** Obtiene el conteo real desde Firestore y actualiza el caché */
export async function getLeadCountAsync(propertyId) {
  try {
    const { getLeadCountByPropertyFirestore } = await import('../services/leadsService.js')
    const count = await getLeadCountByPropertyFirestore(propertyId)
    _leadCache.set(String(propertyId), count)
    return count
  } catch { return 0 }
}

/**
 * Pre-carga conteos de una lista de IDs en paralelo.
 * Devuelve un objeto { [propertyId]: count } listo para usar en el render.
 */
export async function prefetchLeadCounts(propertyIds = []) {
  const results = await Promise.allSettled(propertyIds.map(id => getLeadCountAsync(id)))
  const counts = {}
  propertyIds.forEach((id, i) => {
    counts[String(id)] = results[i].status === 'fulfilled' ? results[i].value : 0
  })
  return counts
}

// ── Estadísticas de vistas ─────────────────────────────────────────────────────
export function trackView(propertyId) {
  try {
    const stats = JSON.parse(localStorage.getItem('sn_stats') || '{}')
    const pid   = String(propertyId)
    stats[pid]  = (stats[pid] || 0) + 1
    localStorage.setItem('sn_stats', JSON.stringify(stats))
    return stats[pid]
  } catch { return 0 }
}

export function getViewCount(propertyId) {
  try {
    const stats = JSON.parse(localStorage.getItem('sn_stats') || '{}')
    return stats[String(propertyId)] || 0
  } catch { return 0 }
}

export function getAllStats() {
  try { return JSON.parse(localStorage.getItem('sn_stats') || '{}') } catch { return {} }
}

// ── Notificaciones internas ───────────────────────────────────────────────────
export function saveNotification(type, data = {}) {
  try {
    const notifs = JSON.parse(localStorage.getItem('sn_notifs') || '[]')
    notifs.unshift({
      id:        Date.now(),
      type,
      data,
      createdAt: new Date().toISOString(),
      read:      false,
    })
    // Máximo 200 notificaciones
    localStorage.setItem('sn_notifs', JSON.stringify(notifs.slice(0, 200)))
  } catch {}
}

export function getNotifications() {
  try { return JSON.parse(localStorage.getItem('sn_notifs') || '[]') } catch { return [] }
}

export function markAllNotificationsRead() {
  try {
    const notifs  = JSON.parse(localStorage.getItem('sn_notifs') || '[]')
    const updated = notifs.map(n => ({ ...n, read: true }))
    localStorage.setItem('sn_notifs', JSON.stringify(updated))
  } catch {}
}

export function getUnreadCount() {
  try {
    const notifs = JSON.parse(localStorage.getItem('sn_notifs') || '[]')
    return notifs.filter(n => !n.read).length
  } catch { return 0 }
}

// ── Función principal: disparar todas las notificaciones ─────────────────────
export function triggerNotification(type, data = {}) {
  // 1. Guardar en historial interno
  saveNotification(type, data)

  // 2. Abrir WhatsApp SOLO para leads (consultas de clientes).
  //    No se activa para 'listing'/'aliado' — no debe abrirse al publicar.
  //    Debe llamarse dentro del gesto del usuario (submit) para evitar bloqueo de pop-ups.
  if (type === 'lead') notifyWhatsApp(type, data)

  // 3. Enviar email (async, falla silenciosamente si no está configurado)
  notifyEmail(type, data)
}

// ════════════════════════════════════════════════════════════════════════════
//  PLANTILLAS DE CORREO HTML (usadas por EmailJS)
// ════════════════════════════════════════════════════════════════════════════
function emailLeadTemplate(d) {
  return `
<!DOCTYPE html><html lang="es"><body style="margin:0;padding:0;background:#f4f6f9;font-family:'Segoe UI',Arial,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table width="600" style="background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,.08)">
  <!-- Header -->
  <tr><td style="background:#D92228;padding:28px 32px;text-align:center">
    <h1 style="margin:0;color:#fff;font-size:22px;font-weight:800">🔔 Nuevo Lead</h1>
    <p style="margin:6px 0 0;color:rgba(255,255,255,.8);font-size:14px">Grupo Sobrenatural Inmobiliaria</p>
  </td></tr>
  <!-- Body -->
  <tr><td style="padding:32px">
    <h2 style="font-size:18px;color:#212121;margin:0 0 20px">Interesado en: <span style="color:#D92228">${d.propertyTitle || '—'}</span></h2>
    <table width="100%" style="border-collapse:collapse">
      ${row('👤 Nombre',   d.name  || '—')}
      ${row('📞 Teléfono', d.phone || '—')}
      ${row('✉️ Correo',   d.email || '—')}
      ${row('💬 Mensaje',  d.msg   || '—')}
      ${row('📅 Fecha',    new Date(d.createdAt || Date.now()).toLocaleString('es-CO'))}
    </table>
    <div style="margin-top:28px;text-align:center">
      <a href="https://wa.me/${WA_NUMBER}?text=${encodeURIComponent('Hola ' + (d.name || 'cliente') + ', vi tu mensaje sobre ' + (d.propertyTitle || 'el inmueble') + '.')}"
         style="background:#25D366;color:#fff;padding:14px 28px;border-radius:10px;text-decoration:none;font-weight:700;font-size:15px;display:inline-block">
        📲 Responder por WhatsApp
      </a>
    </div>
  </td></tr>
  <!-- Footer -->
  <tr><td style="background:#f8f8f8;padding:16px 32px;text-align:center;border-top:1px solid #e0e0e0">
    <p style="margin:0;font-size:12px;color:#767676">Grupo Sobrenatural Inmobiliaria · Santa Marta, Magdalena</p>
  </td></tr>
</table>
</td></tr></table>
</body></html>`
}

function emailListingTemplate(d) {
  const badge = d.badge || (d.negocio === 'arriendo' ? 'Arriendo' : 'Venta')
  return `
<!DOCTYPE html><html lang="es"><body style="margin:0;padding:0;background:#f4f6f9;font-family:'Segoe UI',Arial,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table width="600" style="background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,.08)">
  <tr><td style="background:#D92228;padding:28px 32px;text-align:center">
    <h1 style="margin:0;color:#fff;font-size:22px;font-weight:800">🏠 Nuevo Inmueble — ${badge}</h1>
    <p style="margin:6px 0 0;color:rgba(255,255,255,.8);font-size:14px">Grupo Sobrenatural Inmobiliaria</p>
  </td></tr>
  <tr><td style="padding:32px">
    ${d.image ? `<img src="${d.image}" style="width:100%;height:220px;object-fit:cover;border-radius:10px;margin-bottom:24px" alt="Foto">` : ''}
    <table width="100%" style="border-collapse:collapse">
      ${row('📋 Título',   d.title  || d.titulo || '—')}
      ${row('💰 Precio',   d.price  || '—')}
      ${row('📍 Zona',     d.zone   || d.zona   || '—')}
      ${row('🏷️ Tipo',     d.type   || d.tipo   || '—')}
      ${row('👤 Publicado por', d.userName || 'Aliado')}
    </table>
  </td></tr>
  <tr><td style="background:#f8f8f8;padding:16px 32px;text-align:center;border-top:1px solid #e0e0e0">
    <p style="margin:0;font-size:12px;color:#767676">Grupo Sobrenatural Inmobiliaria · Santa Marta, Magdalena</p>
  </td></tr>
</table>
</td></tr></table>
</body></html>`
}

function row(label, value) {
  return `<tr>
    <td style="padding:10px 14px;background:#f8f8f8;border-radius:6px;font-size:13px;color:#767676;font-weight:600;width:140px;vertical-align:top">${label}</td>
    <td style="padding:10px 14px;font-size:14px;color:#212121;vertical-align:top">${value}</td>
  </tr><tr><td colspan="2" style="height:6px"></td></tr>`
}
