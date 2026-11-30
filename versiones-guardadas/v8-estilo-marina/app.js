// ════════════════════════════════════════════════════════════════════════════
//  Torre Sierra Mar — landing de preventa
//  Foto de la torre con pisos interactivos → clic → maqueta amoblada → ambientes.
// ════════════════════════════════════════════════════════════════════════════
(() => {
'use strict'

// ─── CONFIGURACIÓN EDITABLE ─────────────────────────────────────────────────
const WHATSAPP = '573004994252'
const PROJECT  = 'Torre Sierra Mar'
const N_FLOORS = 18

// Precio base en millones de COP; sube 1,2 % por piso dentro de cada tipología
const TYPES = {
  A:  { label: 'Tipo A', floors: [1, 13], area: 142, beds: 3, baths: 3, base: 980, img: 'img/maqueta-a.jpg',
        desc: 'Sala y comedor abiertos hacia el balcón corrido, cocina con isla y tres alcobas.' },
  B:  { label: 'Tipo B', floors: [14, 17], area: 168, beds: 2, baths: 3, base: 1290, img: 'img/maqueta-b.jpg',
        desc: 'Pisos altos con estudio independiente, vestier en la alcoba principal y vista despejada a la bahía.' },
  PH: { label: 'Penthouse', floors: [18, 18], area: 260, beds: 3, baths: 4, base: 2450, img: 'img/maqueta-ph.jpg',
        desc: 'Último nivel con terraza privada, piscina propia, pérgola y estudio. Solo hay uno.' },
}
// Ambientes: [nombre, foto, x, y (px sobre la maqueta de 1152×864), m²]
const ROOMS = {
  A: [['Sala y comedor', 'sala', 330, 600, 48], ['Cocina', 'cocina', 860, 450, 22], ['Alcoba principal', 'alcoba', 700, 300, 24],
      ['Baño principal', 'bano', 555, 300, 9], ['Alcoba 2', 'alcoba2', 230, 400, 16], ['Alcoba 3', 'alcoba3', 425, 375, 13],
      ['Baño 2', 'bano2', 850, 245, 6], ['Balcón', 'balcon', 610, 185, 28]],
  B: [['Sala', 'sala', 400, 330, 52], ['Cocina', 'cocina', 620, 385, 20], ['Alcoba principal', 'alcoba', 700, 225, 26],
      ['Vestier y baño', 'bano', 880, 410, 14], ['Estudio', 'estudio', 650, 560, 14], ['Alcoba 2', 'alcoba2', 440, 530, 18],
      ['Balcón', 'balcon', 320, 210, 30]],
  PH: [['Sala', 'sala', 250, 345, 46], ['Comedor', 'comedor', 620, 330, 22], ['Cocina', 'cocina', 440, 450, 24],
       ['Alcoba principal', 'alcoba', 735, 350, 30], ['Alcoba 2', 'alcoba2', 500, 535, 18], ['Estudio', 'estudio', 600, 440, 12],
       ['Baño principal', 'bano', 440, 225, 12], ['Terraza y piscina', 'terraza', 870, 520, 90]],
}
// Disponibilidad por defecto; si existe estado.php (Hostinger) se reemplaza por lo que guarde el panel admin.html
let SOLD = new Set([2, 4, 7, 9, 11])
let HOLD = new Set([5, 13])
const ESTADO_URL = 'estado.php'
const BUDGETS = ['Hasta $1.100 millones', 'De $1.100 a $1.500 millones', 'De $1.500 a $2.500 millones', 'Más de $2.500 millones']  // opciones del formulario

// Plan de pagos
const ENTREGA = new Date(2028, 5, 30)   // fecha estimada de entrega
const VISTAS = [[6, 'vista-baja'], [12, 'vista-media'], [99, 'vista-alta']] // hasta piso N → foto

// Calibración de los pisos sobre img/torre.jpg (1280×720)
const IMG_W = 1280, IMG_H = 720
const XS  = [524, 636, 772]   // borde izq · esquina · borde der
const TOP = [139, 127, 105]   // línea de la cubierta
const BOT = [635, 635, 635]   // línea sobre el lobby

// ─── DATOS ──────────────────────────────────────────────────────────────────
const typeOf = n => (n >= TYPES.PH.floors[0] ? 'PH' : n >= TYPES.B.floors[0] ? 'B' : 'A')
const statusOf = n => (SOLD.has(n) ? 'sold' : HOLD.has(n) ? 'hold' : 'ok')
const STATUS_TXT = { ok: 'Disponible', hold: 'Reservado', sold: 'Vendido' }
const priceOf = n => { const t = TYPES[typeOf(n)]; return Math.round(t.base * (1 + (n - t.floors[0]) * 0.012) / 10) * 10 }
const money = m => '$' + m.toLocaleString('es-CO') + ' millones'
const aptName = n => (typeOf(n) === 'PH' ? `Penthouse ${n}01` : `Apartamento ${n}01`)
const $ = id => document.getElementById(id)
const wait = ms => new Promise(r => setTimeout(r, ms))
const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches
const isMobile = () => window.matchMedia('(max-width: 640px)').matches

// ─── TORRE: polígonos de pisos ──────────────────────────────────────────────
const hero = $('explorer'), stage = $('stage'), svg = $('floorsSvg')
const NS = 'http://www.w3.org/2000/svg'
const lineAt = k => XS.map((x, i) => [x, TOP[i] + (BOT[i] - TOP[i]) * k])
const fmt = pts => pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')

const veil = document.createElementNS(NS, 'path')
const outline = [...lineAt(0), ...lineAt(1).reverse()]
veil.setAttribute('d', `M0,0H${IMG_W}V${IMG_H}H0Z M${outline.map(p => p.join(',')).join(' L')}Z`)
veil.setAttribute('fill-rule', 'evenodd'); veil.setAttribute('class', 'veil'); svg.appendChild(veil)

const polys = []
for (let n = 1; n <= N_FLOORS; n++) {
  const top = lineAt((N_FLOORS - n) / N_FLOORS), bot = lineAt((N_FLOORS - n + 1) / N_FLOORS)
  const p = document.createElementNS(NS, 'polygon')
  p.setAttribute('points', fmt([...top, ...bot.reverse()]))
  p.dataset.floor = n
  const t = document.createElementNS(NS, 'title'); t.textContent = `Piso ${n}`; p.appendChild(t)
  svg.appendChild(p); polys[n] = p
}

// imagen (1280×720, object-fit: cover) → coordenadas de pantalla
function toScreen(x, y) {
  const W = stage.clientWidth, H = stage.clientHeight
  const s = Math.max(W / IMG_W, H / IMG_H)
  return [(W - IMG_W * s) / 2 + x * s, (H - IMG_H * s) / 2 + y * s]
}
const floorCenterY = n => { const k = (N_FLOORS - n + 0.5) / N_FLOORS; return TOP[2] + (BOT[2] - TOP[2]) * k }

// ─── Hover / selección ──────────────────────────────────────────────────────
const card = $('floorCard'), rail = $('floorRail')
let hovered = null, pinned = false, busy = false, current = null, hideT = 0, cardHover = false

function fillStatus(el, n) { const s = statusOf(n); el.textContent = STATUS_TXT[s]; el.className = 'fc-status ' + s }

function setHover(n) {
  if (n === hovered) return
  if (hovered) polys[hovered].classList.remove('on')
  hovered = n
  rail.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i + 1 === n))
  svg.classList.toggle('dim', !!n)
  hero.classList.toggle('picked', !!n)
  if (!n) { card.classList.remove('show'); return }
  polys[n].classList.add('on')
  const t = TYPES[typeOf(n)]
  $('fcFloor').textContent = n; fillStatus($('fcStatus'), n)
  $('fcName').textContent = `${aptName(n)} · ${t.label}`
  $('fcArea').textContent = t.area; $('fcBeds').textContent = t.beds; $('fcBaths').textContent = t.baths
  $('fcPrice').textContent = statusOf(n) === 'sold' ? 'Vendido · ver maqueta' : 'Desde ' + money(priceOf(n))
  placeCard(); card.classList.add('show')
}

function placeCard() {
  if (!hovered || isMobile()) { card.style.left = card.style.top = ''; return }
  const y = floorCenterY(hovered)
  const W = stage.clientWidth, H = stage.clientHeight, cw = 232, ch = card.offsetHeight || 260
  let [x, sy] = toScreen(XS[2] + 18, y)
  if (x + cw > W - 64) x = toScreen(XS[0] - 18, y)[0] - cw
  card.style.left = Math.max(12, Math.min(x, W - cw - 12)) + 'px'
  card.style.top = Math.max(12, Math.min(sy - ch / 2, H - ch - 12)) + 'px'
}

svg.addEventListener('mouseover', e => {
  const n = +e.target.dataset?.floor; if (!n || busy || !canHover) return
  clearTimeout(hideT); pinned = false; setHover(n)
})
svg.addEventListener('mouseleave', () => { if (!canHover || pinned) return; hideT = setTimeout(() => !cardHover && setHover(null), 260) })
card.addEventListener('mouseenter', () => { cardHover = true; clearTimeout(hideT) })
card.addEventListener('mouseleave', () => { cardHover = false; if (canHover && !pinned) hideT = setTimeout(() => setHover(null), 260) })

stage.addEventListener('click', e => {
  if (busy) return
  const n = +e.target.dataset?.floor
  if (canHover) { if (n) openFloor(n); return }
  if (n && n === hovered) openFloor(n)
  else { setHover(n || null); pinned = !!n }
})
$('fcOpen').addEventListener('click', () => hovered && openFloor(hovered))
if (!canHover) $('hintText').textContent = 'Toca un piso de la torre'

for (let n = 1; n <= N_FLOORS; n++) {
  const b = document.createElement('button'); b.textContent = n; b.title = `Piso ${n} · ${STATUS_TXT[statusOf(n)]}`
  if (statusOf(n) === 'sold') b.classList.add('sold')
  b.addEventListener('mouseenter', () => { if (!busy) { clearTimeout(hideT); setHover(n) } })
  b.addEventListener('focus', () => { if (!busy) { clearTimeout(hideT); pinned = true; setHover(n) } })
  b.addEventListener('click', () => { if (!canHover && hovered !== n) { setHover(n); pinned = true } else openFloor(n) })
  rail.appendChild(b)
  const o = document.createElement('option'); o.value = n; o.textContent = `Piso ${n} · ${aptName(n)}`; $('formFloor').appendChild(o)
  const so = document.createElement('option'); so.value = n; $('simPiso').appendChild(so)
}
function refreshStatus() {
  rail.querySelectorAll('button').forEach((b, i) => { const n = i + 1; b.classList.toggle('sold', statusOf(n) === 'sold'); b.title = `Piso ${n} · ${STATUS_TXT[statusOf(n)]}` })
  ;[...$('simPiso').options].forEach(o => { const n = +o.value; o.textContent = `Piso ${n} · ${aptName(n)}${statusOf(n) === 'ok' ? '' : ' (' + STATUS_TXT[statusOf(n)].toLowerCase() + ')'}` })
  if (hovered) { const h = hovered; hovered = null; setHover(h) }
  if (current) fillStatus($('apStatus'), current)
  if (typeof simulate === 'function') simulate()
}
async function loadEstado() {
  try {
    const r = await fetch(ESTADO_URL, { cache: 'no-store' })
    if (!r.ok || !(r.headers.get('content-type') || '').includes('json')) return
    const d = await r.json()
    if (!d || !Array.isArray(d.vendidos)) return
    SOLD = new Set(d.vendidos.map(Number)); HOLD = new Set((d.reservados || []).map(Number))
    refreshStatus()
  } catch (_) { /* sin servidor PHP: se quedan los valores por defecto */ }
}
window.addEventListener('resize', placeCard)

// ─── Torre → maqueta ────────────────────────────────────────────────────────
const view = $('aptView'), pins = $('pins'), photo = $('roomPhoto')

let opener = null, openToken = 0, lastFloor = 8
async function openFloor(n) {
  if (busy || current) return
  opener = document.activeElement
  { const r = hero.getBoundingClientRect()
    if (r.top < 64 || r.bottom > window.innerHeight) { hero.scrollIntoView({ behavior: 'smooth', block: 'center' }); await wait(700) } }
  const token = ++openToken
  busy = true; setHover(n); card.classList.remove('show'); lastFloor = n; $('formFloor').value = n
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  // 1. recorta la franja del piso de la foto
  const pts = polys[n].getAttribute('points').split(' ').map(p => toScreen(...p.split(',').map(Number)))
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1])
  const fx = (Math.min(...xs) + Math.max(...xs)) / 2, fy = (Math.min(...ys) + Math.max(...ys)) / 2, fw = Math.max(...xs) - Math.min(...xs)
  const lift = $('lift')
  lift.className = 'lift'; lift.style.transform = ''
  lift.innerHTML = `<img src="${isDay ? 'img/torre-dia.jpg' : 'img/torre.jpg'}" alt="" />`
  lift.style.clipPath = `polygon(${pts.map(p => p[0].toFixed(1) + 'px ' + p[1].toFixed(1) + 'px').join(',')})`
  lift.style.transformOrigin = `${fx}px ${fy}px`
  lift.classList.add('on')
  hero.classList.add('apt', 'zoom')
  fillApartment(n)
  view.hidden = false
  await wait(reduce ? 0 : 300)
  if (token !== openToken) return
  // 2. la franja vuela al centro, se inclina y crece como una losa vista desde arriba
  const fr = $('aptFrame').getBoundingClientRect(), hr = hero.getBoundingClientRect()
  const cx = fr.left - hr.left + fr.width / 2, cy = fr.top - hr.top + fr.height / 2
  const sc = (fr.width * 0.62) / fw
  lift.classList.add('go')
  lift.style.transform = `translate(${cx - fx}px, ${cy - fy}px) perspective(1100px) rotateX(58deg) rotateZ(-24deg) scale(${sc})`
  lift.classList.add('out')
  await wait(reduce ? 0 : 600)
  if (token !== openToken) return
  // 3. aparece la maqueta en el mismo lugar
  view.classList.add('show')
  current = n
  $('aptBack').focus({ preventScroll: true })
  await wait(reduce ? 0 : 300)
  if (token !== openToken) return
  clearLift()
  busy = false
}
function clearLift() { const l = $('lift'); l.className = 'lift'; l.innerHTML = ''; l.style.transform = '' }

function fillApartment(n) {
  const k = typeOf(n), t = TYPES[k]
  $('aptImg').src = t.img
  $('apKicker').textContent = `Piso ${n} · ${t.label}`; fillStatus($('apStatus'), n)
  $('apName').textContent = aptName(n)
  $('apArea').textContent = t.area + ' m²'; $('apBeds').textContent = t.beds; $('apBaths').textContent = t.baths
  $('apPrice').textContent = statusOf(n) === 'sold' ? 'Vendido · pregunta por pisos similares' : 'Desde ' + money(priceOf(n))
  $('apDesc').textContent = t.desc
  const msg = `Hola, me interesa el ${aptName(n)} (piso ${n}) de ${PROJECT}. ¿Me pueden dar más información?`
  $('apWhats').href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`
  pins.innerHTML = ''; $('apRooms').innerHTML = ''
  closeRoom(true); resetTilt()
  { // vista desde el piso
    const foto = VISTAS.find(([max]) => n <= max)[1]
    const li = document.createElement('li'), lb = document.createElement('button')
    lb.className = 'view-item'; lb.dataset.room = 'vista'
    lb.innerHTML = `<span>Vista desde el piso ${n}</span><small>${n >= 13 ? 'Panorámica' : n >= 7 ? 'Bahía' : 'Ciudad y mar'}</small>`
    lb.addEventListener('click', () => openPhoto(`img/${foto}.jpg`, `Vista desde el piso ${n}`, 'vista'))
    li.appendChild(lb); $('apRooms').appendChild(li)
  }
  ROOMS[k].forEach(([name, img, x, y, area], i) => {
    const b = document.createElement('button'); b.className = 'pin'
    b.style.left = (x / 1152 * 100) + '%'; b.style.top = (y / 864 * 100) + '%'
    b.style.animationDelay = (300 + i * 25) + 'ms'
    b.innerHTML = `<i aria-hidden="true"></i><span>${name}</span>`; b.dataset.room = i
    b.setAttribute('aria-label', `Ver foto: ${name}`)
    b.addEventListener('click', () => openRoom(k, i)); pins.appendChild(b)
    const li = document.createElement('li'), lb = document.createElement('button')
    lb.innerHTML = `<span>${name}</span><small>${area} m²</small>`; lb.dataset.room = i
    lb.setAttribute('aria-label', `Ver foto: ${name}, ${area} metros cuadrados`)
    lb.addEventListener('click', () => openRoom(k, i))
    li.appendChild(lb); $('apRooms').appendChild(li)
  })
}

function markRoom(id) { $('apRooms').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.room === String(id))) }

let photoOpener = null
function openPhoto(src, name, id) {
  const im = $('roomImg')
  if (!photo.classList.contains('show')) photoOpener = document.activeElement
  const swap = () => { im.src = src; im.alt = name; $('roomCap').textContent = name; photo.classList.add('show'); markRoom(id); $('roomClose').focus({ preventScroll: true }) }
  if (photo.classList.contains('show')) { photo.classList.remove('show'); setTimeout(swap, 150) } else swap()
}
function openRoom(k, i) { const [name, img] = ROOMS[k][i]; openPhoto(`img/${img}.jpg`, name, i) }
function closeRoom(instant) {
  const wasOpen = photo.classList.contains('show')
  photo.classList.remove('show'); markRoom(null)
  if (instant) { $('roomImg').removeAttribute('src'); return }
  if (wasOpen && photoOpener && document.contains(photoOpener)) photoOpener.focus({ preventScroll: true })
}
$('roomClose').addEventListener('click', () => closeRoom())

// ─── Inclinación 3D de la maqueta (solo mouse; sin "reducir movimiento") ────
const frame = $('aptFrame'), tilt = $('aptTilt')
function resetTilt() { frame.classList.remove('tilting'); tilt.style.setProperty('--rx', '0deg'); tilt.style.setProperty('--ry', '0deg') }
if (canHover && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  frame.addEventListener('pointermove', e => {
    if (photo.classList.contains('show')) return
    const r = frame.getBoundingClientRect()
    const x = Math.max(-0.5, Math.min(0.5, (e.clientX - r.left) / r.width - 0.5))
    const y = Math.max(-0.5, Math.min(0.5, (e.clientY - r.top) / r.height - 0.5))
    tilt.style.setProperty('--ry', (x * 14).toFixed(2) + 'deg')    // máximo ±7°
    tilt.style.setProperty('--rx', (-y * 10).toFixed(2) + 'deg')   // máximo ±5°
    tilt.style.setProperty('--gx', ((x + 0.5) * 100).toFixed(1) + '%')
    tilt.style.setProperty('--gy', ((y + 0.5) * 100).toFixed(1) + '%')
    frame.classList.add('tilting')
  })
  frame.addEventListener('pointerleave', resetTilt)
}

let closing = false
async function backToTower() {
  if (closing || !hero.classList.contains('apt')) return
  closing = true; openToken++
  busy = true; clearLift()
  view.classList.remove('show')
  await wait(150)
  view.hidden = true; closeRoom(true); resetTilt()
  hero.classList.remove('zoom', 'apt')
  current = null; busy = false; closing = false; pinned = false; setHover(null)
  const ok = el => el && el !== document.body && document.contains(el) && !el.closest('#aptView') && el.offsetParent
  const back = [opener, rail.children[lastFloor - 1], $('fcOpen')].find(ok)
  if (back) back.focus({ preventScroll: true })
}
$('aptBack').addEventListener('click', backToTower)
$('apSim').addEventListener('click', async () => {
  const n = current
  await backToTower()
  $('simPiso').value = n; simulate()
  $('simulador').scrollIntoView({ behavior: 'smooth' })
})
window.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (nav.classList.contains('open')) return toggleMenu(false)
    if (photo.classList.contains('show')) return closeRoom()
    if (hero.classList.contains('apt')) return backToTower()
    if (hovered && pinned) { setHover(null); pinned = false }
    return
  }
  // el foco no sale de la vista del apartamento mientras está abierta
  if (e.key === 'Tab' && hero.classList.contains('apt') && !view.hidden) {
    const f = [...view.querySelectorAll('button, a[href], [tabindex]:not([tabindex="-1"])')].filter(el => el.offsetParent && !el.closest('.room-photo:not(.show)'))
    if (!f.length) return
    const first = f[0], last = f[f.length - 1]
    if (!view.contains(document.activeElement)) { e.preventDefault(); first.focus() }
    else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
  }
})

// ─── Piso anterior / siguiente en la ficha ──────────────────────────────────
function stepFloor(d) { const n = Math.min(N_FLOORS, Math.max(1, (hovered || lastFloor) + d)); pinned = true; clearTimeout(hideT); setHover(n); lastFloor = n }
$('fcUp').addEventListener('click', () => stepFloor(1))
$('fcDown').addEventListener('click', () => stepFloor(-1))

// ─── Enlaces de WhatsApp (un solo número, definido arriba) ───────────────────
document.querySelectorAll('[data-wa]').forEach(a => {
  a.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(a.dataset.wa)}`
  a.target = '_blank'; a.rel = 'noopener'
})

// ─── Cifras del proyecto ─────────────────────────────────────────────────────
const areaMin = TYPES.A.area + ' m²', areaMax = TYPES.PH.area + ' m²'
;['areaMin', 'areaMin2'].forEach(id => { $(id).textContent = areaMin })
;['areaMax', 'areaMax2'].forEach(id => { $(id).textContent = areaMax })
$('heroPrecio').textContent = '$' + (TYPES.A.base * 1e6).toLocaleString('es-CO')
BUDGETS.forEach(b => { const o = document.createElement('option'); o.textContent = b; $('hPresu').appendChild(o) })

// ─── Pestañas accesibles (flechas, Inicio y Fin) ─────────────────────────────
function makeTabs(list, items, onSelect) {
  const btns = items.map(([key, label], i) => {
    const b = document.createElement('button')
    b.type = 'button'; b.className = 'tab'; b.role = 'tab'; b.id = `${list.id}-${i}`
    b.textContent = label; b.dataset.key = key
    b.addEventListener('click', () => select(i, false))
    list.appendChild(b); return b
  })
  function select(i, focus) {
    btns.forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1 })
    if (focus) btns[i].focus()
    onSelect(items[i][0], btns[i])
  }
  list.addEventListener('keydown', e => {
    const cur = btns.findIndex(b => b === document.activeElement); if (cur < 0) return
    const n = { ArrowRight: (cur + 1) % btns.length, ArrowLeft: (cur - 1 + btns.length) % btns.length, Home: 0, End: btns.length - 1 }[e.key]
    if (n !== undefined) { e.preventDefault(); select(n, true) }
  })
  select(0, false)
}

// Tipologías
const typeView = $('typeView')
makeTabs($('typeTabs'), Object.entries(TYPES).map(([k, t]) => [k, t.label.toUpperCase()]), (k, tabBtn) => {
  const t = TYPES[k], rep = k === 'A' ? 8 : k === 'B' ? 15 : 18
  const pisos = t.floors[0] === t.floors[1] ? `Piso ${t.floors[0]}` : `Pisos ${t.floors[0]} al ${t.floors[1]}`
  typeView.setAttribute('aria-labelledby', tabBtn.id)
  typeView.innerHTML = `<figure class="ph"><img src="${t.img}" alt="Maqueta amoblada, ${t.label}" /></figure>
    <div>
      <h3 class="t-name">${k === 'PH' ? 'Penthouse' : 'Apto tipo ' + k}</h3>
      <p class="t-area">${t.area} m²</p>
      <ul class="t-list"><li><svg class="i" aria-hidden="true"><use href="#i-bed"/></svg>${t.beds} habitaciones</li><li><svg class="i" aria-hidden="true"><use href="#i-bath"/></svg>${t.baths} baños</li><li><svg class="i" aria-hidden="true"><use href="#i-lobby"/></svg>${pisos}</li></ul>
      <p>${t.desc}</p>
      <p class="t-price">Desde ${money(t.base)}</p>
      <div class="t-actions"><button class="btn btn-navy" data-open-floor="${rep}">Ver en la torre</button><a class="btn btn-blue" href="#simulador">Simular pagos</a></div>
    </div>`
})
// Ambientes
const AMBIENTES = [['sala', 'Sala y comedor'], ['comedor', 'Comedor'], ['cocina', 'Cocina'], ['alcoba', 'Alcoba principal'], ['bano', 'Baño principal'], ['balcon', 'Balcón'], ['estudio', 'Estudio'], ['terraza', 'Terraza y piscina']]
makeTabs($('ambTabs'), AMBIENTES.map(([f, n]) => [f, n.toUpperCase()]), (f, tabBtn) => {
  const name = AMBIENTES.find(a => a[0] === f)[1]
  $('ambView').setAttribute('aria-labelledby', tabBtn.id)
  $('ambImg').src = `img/${f}.jpg`; $('ambImg').alt = name; $('ambCap').textContent = name
})
document.addEventListener('click', e => { const b = e.target.closest('[data-open-floor]'); if (b) openFloor(+b.dataset.openFloor) })

// ─── Formularios de contacto (validan al salir del campo y envían por WhatsApp) ─
const RULES = {
  nombre:  [v => v.trim().length >= 2, 'Escribe tu nombre para que el asesor sepa a quién llamar.'],
  tel:     [v => v.replace(/\D/g, '').length >= 7, 'Escribe un número de al menos 7 dígitos, por ejemplo 300 123 4567.'],
  correo:  [v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()), 'Escribe un correo como nombre@dominio.com.'],
  consent: [(v, el) => el.checked, 'Marca la casilla para que podamos contactarte.'],
}
function bindLead(form, makeText) {
  const fields = [...form.querySelectorAll('[data-rule]')]
  const check = (el, show) => {
    const [ok, msg] = RULES[el.dataset.rule], good = ok(el.value, el), err = $(el.id + '-err')
    if (show && !good) { el.setAttribute('aria-invalid', 'true'); err.textContent = msg }
    else { el.removeAttribute('aria-invalid'); err.textContent = '' }
    return good
  }
  fields.forEach(el => {
    const consent = el.dataset.rule === 'consent'
    el.addEventListener(consent ? 'change' : 'blur', () => { if (!consent || el.getAttribute('aria-invalid')) check(el, !consent) })
    el.addEventListener('input', () => { if (el.getAttribute('aria-invalid')) check(el, false) })
  })
  // borrador: se guarda en este navegador y se recupera al volver (nunca el consentimiento)
  const KEY = 'torre-sm-' + form.id, saved = form.querySelectorAll('input:not([type=checkbox]), select, textarea')
  try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d) saved.forEach(el => { if (d[el.id]) el.value = d[el.id] }) } catch (_) {}
  form.addEventListener('input', () => { try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries([...saved].map(el => [el.id, el.value])))) } catch (_) {} })
  form.addEventListener('submit', e => {
    e.preventDefault()
    const bad = fields.filter(el => !check(el, true))
    if (bad.length) { bad[0].focus(); return }
    const f = Object.fromEntries(new FormData(form))
    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(makeText(f).trim())}`, '_blank', 'noopener')
    try { localStorage.removeItem(KEY) } catch (_) {}
  })
}
bindLead($('heroForm'), f => `Hola, soy ${f.nombre} (${f.tel}). Mi correo es ${f.correo}. Quiero recibir información de ${PROJECT}. Mi presupuesto de inversión: ${f.presupuesto}.`)
bindLead($('contactForm'), f => `Hola, soy ${f.nombre} (${f.tel}). Mi correo es ${f.correo}. Quiero agendar una visita a ${PROJECT}, me interesa el piso ${f.piso}.`)

// ─── Menú, y sección activa en el encabezado ─────────────────────────────────
const nav = $('nav')
function setMenuIcon(open) { $('menuBtn').innerHTML = `<svg class="i" aria-hidden="true"><use href="#i-${open ? 'close' : 'menu'}"/></svg>` }
function toggleMenu(open) { nav.classList.toggle('open', open); $('menuBtn').setAttribute('aria-expanded', open); $('menuBtn').setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú'); setMenuIcon(open); if (!open) $('menuBtn').focus({ preventScroll: true }) }
$('menuBtn').addEventListener('click', () => toggleMenu(!nav.classList.contains('open')))
$('navLinks').addEventListener('click', e => { if (e.target.closest('a') && nav.classList.contains('open')) { nav.classList.remove('open'); $('menuBtn').setAttribute('aria-expanded', false); setMenuIcon(false); $('menuBtn').setAttribute('aria-label', 'Abrir menú') } })
// en celular el botón flotante de WhatsApp se oculta mientras la torre está en pantalla (taparía sus botones)
if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => document.body.classList.toggle('ex-on', e.isIntersecting), { threshold: 0.15 }).observe(hero)
const spy = { top: 'top', proyecto: 'proyecto', datos: 'proyecto', amenidades: 'amenidades', ubicacion: 'amenidades', paraiso: 'amenidades', apartamentos: 'apartamentos', simulador: 'simulador', contacto: 'contacto' }
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(en => {
    if (!en.isIntersecting) return
    const id = spy[en.target.id]
    $('navLinks').querySelectorAll('a').forEach(a => { const on = a.getAttribute('href') === '#' + id; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current') })
  }), { rootMargin: '-45% 0px -50% 0px' })
  Object.keys(spy).forEach(id => { const el = $(id); if (el) io.observe(el) })
}

// ─── Día / noche ────────────────────────────────────────────────────────────
let isDay = false
function setDay(d) {
  isDay = d; hero.classList.toggle('is-day', d)
  $('btnDia').classList.toggle('on', d); $('btnNoche').classList.toggle('on', !d)
  $('btnDia').setAttribute('aria-pressed', d); $('btnNoche').setAttribute('aria-pressed', !d)
}
$('btnDia').addEventListener('click', e => { e.stopPropagation(); setDay(true) })
$('btnNoche').addEventListener('click', e => { e.stopPropagation(); setDay(false) })

// ─── Simulador de pagos ─────────────────────────────────────────────────────
const cop = v => '$' + Math.round(v).toLocaleString('es-CO')
const mesesHastaEntrega = () => { const h = new Date(); return Math.max(1, (ENTREGA.getFullYear() - h.getFullYear()) * 12 + ENTREGA.getMonth() - h.getMonth()) }
$('simMeses').value = mesesHastaEntrega()
$('simPiso').value = 8
function simulate() {
  const n = +$('simPiso').value || 1, t = TYPES[typeOf(n)]
  const precio = priceOf(n) * 1e6
  const sep = Math.max(0, +$('simSep').value || 0) * 1e6
  const pct = +$('simIni').value, meses = Math.max(1, Math.round(+$('simMeses').value || 1))
  const ini = precio * pct / 100, mensual = Math.max(0, ini - sep) / meses, saldo = precio - ini
  const ea = Math.max(0, +$('simTasa').value || 0) / 100, nPag = +$('simPlazo').value * 12
  const im = Math.pow(1 + ea, 1 / 12) - 1
  const cuota = im > 0 ? saldo * im / (1 - Math.pow(1 + im, -nPag)) : saldo / nPag
  $('simIniTxt').textContent = pct + ' %'
  $('simApt').textContent = `${aptName(n)} · ${t.label} · ${STATUS_TXT[statusOf(n)]}`
  $('simPrecio').textContent = cop(precio)
  $('simRSep').textContent = cop(sep)
  $('simRIni').textContent = `${cop(ini)} (${pct} %)`
  $('simRMes').textContent = `${cop(mensual)} × ${meses}`
  $('simRSaldo').textContent = cop(saldo)
  $('simRCred').textContent = `${cop(cuota)} / mes`
  const txt = `Hola, hice esta simulación en ${PROJECT}:\n• ${aptName(n)} (piso ${n}) · ${cop(precio)}\n• Separación: ${cop(sep)}\n• Cuota inicial ${pct} %: ${cop(ini)}, en ${meses} cuotas de ${cop(mensual)}\n• Saldo a financiar: ${cop(saldo)} (cuota estimada ${cop(cuota)}/mes a ${$('simPlazo').value} años)\n¿Me pueden asesorar?`
  $('simWhats').href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(txt)}`
}
;['simPiso', 'simSep', 'simIni', 'simMeses', 'simTasa', 'simPlazo'].forEach(id => $(id).addEventListener('input', simulate))
refreshStatus()
loadEstado()
setInterval(loadEstado, 60000)

// ─── Intro: los pisos se iluminan de abajo hacia arriba ─────────────────────
setTimeout(() => {
  for (let n = 1; n <= N_FLOORS; n++) setTimeout(() => {
    polys[n].classList.add('sweep'); setTimeout(() => polys[n].classList.remove('sweep'), 300)
  }, n * 10)
}, 600)
// precarga de maquetas y fotos
setTimeout(() => ['maqueta-a', 'maqueta-b', 'maqueta-ph', 'sala', 'cocina', 'alcoba', 'bano', 'balcon', 'estudio', 'terraza', 'torre-dia']
  .forEach(f => { const i = new Image(); i.src = `img/${f}.jpg` }), 1500)

const q = +new URLSearchParams(location.search).get('piso')
if (q >= 1 && q <= N_FLOORS) setTimeout(() => openFloor(q), 900)
})()
