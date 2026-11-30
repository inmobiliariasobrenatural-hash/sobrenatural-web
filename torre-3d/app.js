// ════════════════════════════════════════════════════════════════════════════
//  Bahía Marina · página de comercialización (Grupo Sobrenatural)
//  El edificio con sus 23 pisos interactivos, los planos de los 16 tipos,
//  recorrido 360°, simulador de pagos y contacto por WhatsApp.
// ════════════════════════════════════════════════════════════════════════════
(() => {
'use strict'

// ─── CONFIGURACIÓN EDITABLE ─────────────────────────────────────────────────
const WHATSAPP = '573004994252'      // número de la inmobiliaria (sin + ni espacios)
const PROJECT  = 'Bahía Marina'
const N_FLOORS = 23
const AREA_MIN = '34,37', AREA_MAX = '127,97'
const PRICE_FROM = 328               // millones de COP, "desde" (dato público del proyecto)

// Tipos de apartamento y su plano: [clave, nombre, área m², archivo del plano]
const PLANOS = [
  ['1',    'Tipo 1',      '41,99',  'bm/plano-1.jpg'],
  ['2y3',  'Tipo 2 y 3',  '40,51',  'bm/plano-2y3.jpg'],
  ['4',    'Tipo 4',      '34,61',  'bm/plano-4.jpg'],
  ['5',    'Tipo 5',      '85,83',  'bm/plano-5.jpg'],
  ['6',    'Tipo 6',      '43,86',  'bm/plano-6.jpg'],
  ['7',    'Tipo 7',      '43,33',  'bm/plano-7.jpg'],
  ['10y11','Tipo 10 y 11','34,37',  'bm/plano-10y11.jpg'],
  ['12',   'Tipo 12',     '41,45',  'bm/plano-12.jpg'],
  ['13',   'Tipo 13',     '127,97', 'bm/plano-13.jpg'],
  ['14',   'Tipo 14',     '118,27', 'bm/plano-14.jpg'],
  ['15',   'Tipo 15',     '78,44',  'bm/plano-15.jpg'],
  ['16',   'Tipo 16',     '88,36',  'bm/plano-16.jpg'],
]
// Recorridos virtuales (Kuula) por número de habitaciones
const TOURS = [['1 habitación', '7c2vZ'], ['2 habitaciones', '7c2vV'], ['3 habitaciones', '7HdfG']]
const tourUrl = id => `https://kuula.co/share/collection/${id}?logo=0&info=0&fs=1&vr=1&initload=0&thumbs=1`

// Calibración de los pisos sobre bm/hero.jpg (1920×1171): borde izq · esquina · borde der
const IMG_W = 1920, IMG_H = 1171
const XS  = [797, 968, 1123]
const TOP = [437, 456, 430]    // línea bajo la cubierta
const BOT = [1075, 1100, 1074] // línea sobre el podio

// ─── UTILIDADES ─────────────────────────────────────────────────────────────
const $ = id => document.getElementById(id)
const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches
const isMobile = () => window.matchMedia('(max-width: 767.98px)').matches
const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const svgI = n => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`
const cop = v => '$' + Math.round(v).toLocaleString('es-CO')
const waLink = text => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`

document.querySelectorAll('[data-wa]').forEach(a => { a.href = waLink(a.dataset.wa); a.target = '_blank'; a.rel = 'noopener' })

// ─── EL EDIFICIO: pisos interactivos ────────────────────────────────────────
const hero = $('explorer'), stage = $('stage'), svg = $('floorsSvg'), card = $('floorCard'), rail = $('floorRail')
const NS = 'http://www.w3.org/2000/svg'
const lineAt = k => XS.map((x, i) => [x, TOP[i] + (BOT[i] - TOP[i]) * k])
const fmt = pts => pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')
const polys = []
for (let n = 1; n <= N_FLOORS; n++) {
  const top = lineAt((N_FLOORS - n) / N_FLOORS), bot = lineAt((N_FLOORS - n + 1) / N_FLOORS)
  const p = document.createElementNS(NS, 'polygon')
  p.setAttribute('points', fmt([...top, ...bot.reverse()])); p.dataset.floor = n
  const t = document.createElementNS(NS, 'title'); t.textContent = `Piso ${n}`; p.appendChild(t)
  svg.appendChild(p); polys[n] = p
}
// imagen (cover) → coordenadas de pantalla
function toScreen(x, y) {
  const W = stage.clientWidth, H = stage.clientHeight, s = Math.max(W / IMG_W, H / IMG_H)
  return [(W - IMG_W * s) / 2 + x * s, (H - IMG_H * s) / 2 + y * s]
}
const floorCenterY = n => { const k = (N_FLOORS - n + .5) / N_FLOORS; return TOP[2] + (BOT[2] - TOP[2]) * k }

let hovered = null, pinned = false, hideT = 0, cardHover = false, lastFloor = 12
$('fcMin').textContent = AREA_MIN; $('fcMax').textContent = AREA_MAX
$('fcPrice').textContent = `Desde $${PRICE_FROM} millones`

function setHover(n) {
  if (n === hovered) return
  if (hovered) polys[hovered].classList.remove('on')
  hovered = n
  rail.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i + 1 === n))
  hero.classList.toggle('picked', !!n && isMobile())
  if (!n) { card.classList.remove('show'); return }
  lastFloor = n; polys[n].classList.add('on')
  $('fcFloor').textContent = n; $('fcName').textContent = `Piso ${n} de ${N_FLOORS}`
  placeCard(); card.classList.add('show')
}
function placeCard() {
  if (!hovered || isMobile()) { card.style.left = card.style.top = ''; return }
  const y = floorCenterY(hovered), W = stage.clientWidth, H = stage.clientHeight, cw = 240, ch = card.offsetHeight || 300
  let [x, sy] = toScreen(XS[2] + 28, y)
  if (x + cw > W - 80) x = toScreen(XS[0] - 28, y)[0] - cw
  card.style.left = Math.max(12, Math.min(x, W - cw - 12)) + 'px'
  card.style.top = Math.max(12, Math.min(sy - ch / 2, H - ch - 12)) + 'px'
}
svg.addEventListener('mouseover', e => { const n = +e.target.dataset?.floor; if (!n || !canHover) return; clearTimeout(hideT); pinned = false; setHover(n) })
svg.addEventListener('mouseleave', () => { if (!canHover || pinned) return; hideT = setTimeout(() => !cardHover && setHover(null), 260) })
card.addEventListener('mouseenter', () => { cardHover = true; clearTimeout(hideT) })
card.addEventListener('mouseleave', () => { cardHover = false; if (canHover && !pinned) hideT = setTimeout(() => setHover(null), 260) })
svg.addEventListener('click', e => { const n = +e.target.dataset?.floor; if (n) { pinned = true; clearTimeout(hideT); setHover(n) } else { pinned = false; setHover(null) } })
for (let n = 1; n <= N_FLOORS; n++) {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.title = `Piso ${n}`; b.setAttribute('aria-label', `Ver piso ${n}`)
  b.addEventListener('mouseenter', () => { clearTimeout(hideT); setHover(n) })
  b.addEventListener('focus', () => { clearTimeout(hideT); pinned = true; setHover(n) })
  b.addEventListener('click', () => { pinned = true; setHover(n) })
  rail.appendChild(b)
}
const step = d => { const n = Math.min(N_FLOORS, Math.max(1, (hovered || lastFloor) + d)); pinned = true; clearTimeout(hideT); setHover(n) }
$('fcUp').addEventListener('click', () => step(1))
$('fcDown').addEventListener('click', () => step(-1))
if (!canHover) $('hintText').textContent = 'Toca un piso del edificio'
window.addEventListener('resize', placeCard)
// intro: los pisos se iluminan de abajo hacia arriba
if (!reduce()) setTimeout(() => { for (let n = 1; n <= N_FLOORS; n++) setTimeout(() => { polys[n].classList.add('sweep'); setTimeout(() => polys[n].classList.remove('sweep'), 300) }, n * 10) }, 600)

// ─── Pestañas accesibles (flechas, Inicio y Fin) ────────────────────────────
function makeTabs(list, items, onSelect) {
  const btns = items.map(([key, label], i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'tab'; b.role = 'tab'; b.id = `${list.id}-${i}`
    b.textContent = label; b.addEventListener('click', () => select(i, false)); list.appendChild(b); return b
  })
  function select(i, focus) {
    btns.forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1 })
    if (focus) btns[i].focus()
    onSelect(i, btns[i])
  }
  list.addEventListener('keydown', e => {
    const cur = btns.findIndex(b => b === document.activeElement); if (cur < 0) return
    const n = { ArrowRight: (cur + 1) % btns.length, ArrowLeft: (cur - 1 + btns.length) % btns.length, Home: 0, End: btns.length - 1 }[e.key]
    if (n !== undefined) { e.preventDefault(); select(n, true) }
  })
  select(0, false)
}

// ─── Apartamentos: un plano por tipo ────────────────────────────────────────
makeTabs($('planTabs'), PLANOS.map(p => [p[0], p[1]]), (i, tab) => {
  const [, nombre, area, img] = PLANOS[i]
  $('planView').setAttribute('aria-labelledby', tab.id)
  $('planImg').src = img; $('planImg').alt = `Plano del apartamento ${nombre.toLowerCase()}, ${area} metros cuadrados`
  $('planName').textContent = 'Apto ' + nombre.toLowerCase()
  $('planArea').textContent = `${area} m²`
  $('planWa').href = waLink(`Hola, quiero información del apartamento ${nombre.toLowerCase()} (${area} m²) de ${PROJECT}. ¿Qué pisos y precios hay disponibles?`)
})

// ─── Recorrido 360° (se carga solo al pulsar, para no hacer lenta la página) ─
let tourIdx = 0
makeTabs($('tourTabs'), TOURS.map(t => [t[1], t[0]]), (i, tab) => {
  tourIdx = i
  $('tourView').setAttribute('aria-labelledby', tab.id)
  $('tourView').querySelectorAll('iframe').forEach(f => f.remove())
  $('tourView').querySelector('.tour-cover').hidden = false
  $('tourTitle').textContent = 'Apartamento de ' + TOURS[i][0]
  $('tourAlt').href = tourUrl(TOURS[i][1])
})
$('tourGo').addEventListener('click', () => {
  const f = document.createElement('iframe')
  f.src = tourUrl(TOURS[tourIdx][1]); f.title = `Recorrido virtual 360°, apartamento de ${TOURS[tourIdx][0]}`
  f.allow = 'fullscreen; xr-spatial-tracking; accelerometer; gyroscope'; f.allowFullscreen = true
  $('tourView').appendChild(f); $('tourView').querySelector('.tour-cover').hidden = true
})

// ─── Simulador de pagos (valores de ejemplo editables) ──────────────────────
function simulate() {
  const precio = Math.max(1, +$('simValor').value || 0) * 1e6
  const sep = Math.max(0, +$('simSep').value || 0) * 1e6
  const pct = +$('simIni').value, meses = Math.max(1, Math.round(+$('simMeses').value || 1))
  const ini = precio * pct / 100, mensual = Math.max(0, ini - sep) / meses, saldo = precio - ini
  const ea = Math.max(0, +$('simTasa').value || 0) / 100, nPag = +$('simPlazo').value * 12, im = Math.pow(1 + ea, 1 / 12) - 1
  const cuota = im > 0 ? saldo * im / (1 - Math.pow(1 + im, -nPag)) : saldo / nPag
  $('simIniTxt').textContent = pct + ' %'
  $('simPrecio').textContent = cop(precio)
  $('simRSep').textContent = cop(sep); $('simRIni').textContent = `${cop(ini)} (${pct} %)`
  $('simRMes').textContent = `${cop(mensual)} × ${meses}`; $('simRSaldo').textContent = cop(saldo); $('simRCred').textContent = `${cop(cuota)} / mes`
  $('simWhats').href = waLink(`Hola, hice esta simulación en ${PROJECT}:\n• Valor: ${cop(precio)}\n• Separación: ${cop(sep)}\n• Cuota inicial ${pct} %: ${cop(ini)}, en ${meses} cuotas de ${cop(mensual)}\n• Saldo a financiar: ${cop(saldo)} (cuota estimada ${cop(cuota)}/mes a ${$('simPlazo').value} años)\n¿Me pueden asesorar?`)
}
;['simValor', 'simSep', 'simIni', 'simMeses', 'simTasa', 'simPlazo'].forEach(id => $(id).addEventListener('input', simulate))
simulate()

// ─── Formulario de contacto (valida al salir del campo y abre WhatsApp) ─────
const form = $('visitForm')
const RULES = {
  fNombre: [v => v.trim().length >= 2, 'Escribe tu nombre para que el asesor sepa a quién llamar.'],
  fTel: [v => v.replace(/\D/g, '').length >= 7, 'Escribe un número de al menos 7 dígitos, por ejemplo 300 123 4567.'],
  fCorreo: [v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()), 'Escribe un correo como nombre@dominio.com.'],
  fOk: [(v, el) => el.checked, 'Marca la casilla para que podamos contactarte.'],
}
function checkField(id, show) {
  const el = $(id), [ok, msg] = RULES[id], good = ok(el.value, el), err = $(id.replace('f', 'e'))
  if (show && !good) { el.setAttribute('aria-invalid', 'true'); err.textContent = msg } else { el.removeAttribute('aria-invalid'); err.textContent = '' }
  return good
}
Object.keys(RULES).forEach(id => {
  if (id === 'fOk') { $(id).addEventListener('change', () => { if ($(id).getAttribute('aria-invalid')) checkField(id, false) }); return }
  $(id).addEventListener('blur', () => checkField(id, true))
  $(id).addEventListener('input', () => { if ($(id).getAttribute('aria-invalid')) checkField(id, false) })
})
const DRAFT = 'bahia-marina-contacto'   // borrador local; nunca se guarda el consentimiento
try { const d = JSON.parse(localStorage.getItem(DRAFT) || 'null'); if (d) ['fNombre', 'fTel', 'fCorreo', 'fPresu'].forEach(id => { if (d[id]) $(id).value = d[id] }) } catch (_) {}
form.addEventListener('input', () => { try { localStorage.setItem(DRAFT, JSON.stringify(Object.fromEntries(['fNombre', 'fTel', 'fCorreo', 'fPresu'].map(id => [id, $(id).value])))) } catch (_) {} })
form.addEventListener('submit', e => {
  e.preventDefault()
  const bad = Object.keys(RULES).filter(id => !checkField(id, true))
  if (bad.length) { $(bad[0]).focus(); return }
  const f = new FormData(form)
  window.open(waLink(`Hola, soy ${f.get('nombre')} (${f.get('tel')}). Mi correo es ${f.get('correo')}. Quiero recibir información de ${PROJECT}. Mi presupuesto de inversión: ${f.get('presupuesto')}.`), '_blank', 'noopener')
  try { localStorage.removeItem(DRAFT) } catch (_) {}
})

// ─── Menú, sección activa y botón flotante ──────────────────────────────────
const nav = $('nav'), menuBtn = $('menuBtn')
const setMenuIcon = open => { menuBtn.innerHTML = svgI(open ? 'close' : 'menu') }
function toggleMenu(open) { nav.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', open); menuBtn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú'); setMenuIcon(open); if (!open) menuBtn.focus({ preventScroll: true }) }
menuBtn.addEventListener('click', () => toggleMenu(!nav.classList.contains('open')))
$('navLinks').addEventListener('click', e => { if (e.target.closest('a') && nav.classList.contains('open')) { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', false); setMenuIcon(false); menuBtn.setAttribute('aria-label', 'Abrir menú') } })
window.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return
  if (nav.classList.contains('open')) return toggleMenu(false)
  if (hovered && pinned) { pinned = false; setHover(null) }
})
const spy = { proyecto: 'proyecto', invertir: 'invertir', apartamentos: 'apartamentos', interiores: 'interiores', recorrido: 'recorrido', amenidades: 'amenidades', ubicacion: 'amenidades', simulador: 'simulador', contacto: 'simulador' }
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(en => {
    if (!en.isIntersecting) return
    const id = spy[en.target.id]
    $('navLinks').querySelectorAll('a').forEach(a => { const on = a.getAttribute('href') === '#' + id; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current') })
  }), { rootMargin: '-45% 0px -50% 0px' })
  Object.keys(spy).forEach(id => { const el = $(id); if (el) io.observe(el) })
  // en celular el botón flotante se oculta mientras el edificio está en pantalla
  new IntersectionObserver(([e]) => document.body.classList.toggle('hero-on', e.isIntersecting), { threshold: .25 }).observe(hero)
}
// precarga de planos
setTimeout(() => PLANOS.forEach(p => { const i = new Image(); i.src = p[3] }), 2500)
})()
