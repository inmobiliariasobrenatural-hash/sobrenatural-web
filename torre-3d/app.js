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

const TYPES = [
  { id: '1',  label: 'Tipo 1',        area: 41.99,  rango: 'De $328 a $365 millones', hab: 'Estudio con balcón',
    plan: 'bm/planos/tipo-1.jpg', model: 'modelos/tipo-1.glb',
    desc: 'Estudio alargado con cocina lineal, zona de cama, sala pequeña y balcón al frente; baño al fondo.' },
  { id: '2',  label: 'Tipo 2 y 3',    area: 40.51,  rango: 'De $328 a $365 millones', hab: 'Estudio con balcón',
    plan: 'bm/planos/tipo-2.jpg', model: 'modelos/tipo-2.glb',
    desc: 'Estudio con cocina lineal, cama, sala y balcón al frente; baño al fondo.' },
  { id: '4',  label: 'Tipo 4',        area: 34.61,  rango: 'De $328 a $365 millones', hab: 'Estudio',
    plan: 'bm/planos/tipo-4.jpg', model: 'modelos/tipo-4.glb',
    desc: 'Estudio de 34,61 m² con cocina al fondo, zona de cama y sala, y balcón corto.' },
  { id: '5',  label: 'Tipo 5',        area: 85.83,  rango: 'De $610 a $700 millones', hab: '2 alcobas',
    plan: 'bm/planos/tipo-5.jpg', model: 'modelos/tipo-5.glb',
    desc: 'Dos alcobas con baño, sala y comedor abiertos hacia el balcón, y cocina integrada.' },
  { id: '6',  label: 'Tipo 6',        area: 43.86,  rango: 'De $328 a $365 millones', hab: 'Estudio con balcón',
    plan: 'bm/planos/tipo-6.jpg', model: 'modelos/tipo-6.glb', render: 'bm/renders/tipo-6.webp',
    desc: 'Estudio en un solo ambiente: alcoba con balcón al frente, sala, comedor redondo, cocina lineal y baño con ducha.' },
  { id: '7',  label: 'Tipo 7',        area: 43.33,  rango: 'De $328 a $365 millones', hab: 'Estudio con balcón',
    plan: 'bm/planos/tipo-7.jpg', model: 'modelos/tipo-7.glb', render: 'bm/renders/tipo-7.webp',
    desc: 'Estudio con balcón, alcoba al frente, sala, comedor y cocina en línea.' },
  { id: '10', label: 'Tipo 10 y 11', area: 34.37,  rango: 'De $328 a $365 millones', hab: 'Estudio',
    plan: 'bm/planos/tipo-10.jpg', model: 'modelos/tipo-10.glb',
    desc: 'Estudio con cama en el extremo, sala, cocina lineal y baño al fondo.' },
  { id: '12', label: 'Tipo 12',       area: 41.45,  rango: 'De $328 a $365 millones', hab: 'Estudio con balcón',
    plan: 'bm/planos/tipo-12.jpg', model: 'modelos/tipo-12.glb', render: 'bm/renders/tipo-12.webp',
    desc: 'Estudio angosto con balcón, cocina lineal, sala, alcoba y baño al fondo.' },
  { id: '13', label: 'Tipo 13',       area: 127.97, rango: 'De $860 millones o más', hab: '3 alcobas',
    plan: 'bm/planos/tipo-13.jpg', model: 'modelos/tipo-13.glb', render: 'bm/renders/tipo-13.webp',
    desc: 'Tres alcobas (dos con baño compartido y principal con baño y balcón), sala y comedor abiertos a una cocina con isla, y balcón corrido.' },
  { id: '14', label: 'Tipo 14',       area: 118.27, rango: 'De $860 millones o más', hab: '3 alcobas',
    plan: 'bm/planos/tipo-14.jpg', model: 'modelos/tipo-14.glb', render: 'bm/renders/tipo-14.webp',
    desc: 'Tres alcobas, sala y comedor con cocina con isla, y balcón corrido a lo largo de la fachada.' },
  { id: '15', label: 'Tipo 15',       area: 78.44,  rango: 'De $610 a $700 millones', hab: '2 alcobas',
    plan: 'bm/planos/tipo-15.jpg', model: 'modelos/tipo-15.glb',
    desc: 'Dos alcobas con baños, sala y comedor abiertos a una cocina con isla, y balcón.' },
  { id: '16', label: 'Tipo 16',       area: 88.36,  rango: 'De $610 a $700 millones', hab: '2 alcobas',
    plan: 'bm/planos/tipo-16.jpg', model: 'modelos/tipo-16.glb',
    desc: 'Dos alcobas con baños, amplia sala y comedor con cocina con isla, y balcón.' },
]
const BANOS = { '1': 1, '2': 1, '4': 1, '5': 2, '6': 1, '7': 1, '10': 1, '12': 1, '13': 3, '14': 3, '15': 2, '16': 2 }
const VALOR_DEFECTO = { 'De $328 a $365 millones': 328, 'De $610 a $700 millones': 610, 'De $860 millones o más': 860 }
TYPES.forEach(t => { t.banos = BANOS[t.id] })
const typeById = id => TYPES.find(t => t.id === id)
const m2 = n => n.toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' m²'
const alcobas = t => (/(\d) alcoba/.exec(t.hab || '') || [0, 0])[1] | 0
const FLOOR_TYPES = {
  low: ['1', '2', '4', '5', '10', '12'], mid: ['6', '7', '12', '1', '2', '4', '5', '10', '15'], high: ['13', '14', '7', '12', '1', '2', '10', '16']
}
// qué hay en cada piso (planta y tipos disponibles)
function level(n) {
  if (n <= 2) return { tag: 'Servicios', title: `Piso ${n} · Parqueaderos y servicios`, blurb: 'Parqueaderos y áreas de servicio del edificio. Aquí no hay apartamentos.', types: [], plan: `bm/plantas/p${n}.webp`, planNote: true }
  if (n === 3) return { tag: 'Gimnasio y spa', title: 'Piso 3 · Gimnasio, spa y apartamentos', blurb: 'Gimnasio, spa y los primeros apartamentos del edificio.', types: FLOOR_TYPES.low, plan: 'bm/plantas/p3.webp', render: 'bm/renders/piso-3.webp' }
  if (n === 4) return { tag: 'Zonas sociales', title: 'Piso 4 · Zonas sociales y apartamentos', blurb: 'Coworking, salón de juegos, cuarto infantil y apartamentos.', types: FLOOR_TYPES.low, plan: 'bm/plantas/p4.webp', render: 'bm/renders/piso-4.webp' }
  if (n <= 17) return { tag: 'Piso tipo', title: `Piso ${n} · Piso tipo`, blurb: 'Nueve tipologías por piso, de estudios a dos alcobas.', types: FLOOR_TYPES.mid, plan: 'bm/plantas/p5-17.webp' }
  if (n <= 22) return { tag: 'Pisos altos', title: `Piso ${n} · Pisos altos`, blurb: 'Los apartamentos más grandes, de hasta tres alcobas y 128 m².', types: FLOOR_TYPES.high, plan: 'bm/plantas/p18-22.webp' }
  return { tag: 'Cubierta', title: 'Piso 23 · Cubierta, piscina y skybar', blurb: 'Piscina infinita y skybar con vista a la bahía.', types: [], plan: 'bm/zonas/piscina.webp', planNote: true }
}
const PREFERRED = ['13', '14', '6', '7', '12']
const SCENES = {
  '7c2vV': { sala: '5CcVy', comedor: '5CcV2', cocina: '5CcVw', alcoba: '5CcV3', bano: '5CcVV', balcon: '5CcVy', alcoba2: '5CcVR', bano2: '5CcVs' },
  '7c2vZ': { alcoba: '5Ccgk', cocina: '5CcgP', bano: '5Ccgl', sala: '5Ccgk', comedor: '5Ccgk', balcon: '5Ccgk', alcoba2: '5Ccgk', bano2: '5Ccgq' },
  '7HdfG': { sala: 'hBT7j', comedor: 'hBT7j', cocina: 'hBT7j', balcon: 'hBT7j', alcoba: 'hB3P2', alcoba2: 'hB32l', alcoba3: 'hBRLr', bano: 'hBRbJ', bano2: 'hB2jr' }
}
const sceneKey = n => /alcoba 3|hab.*3/i.test(n) ? 'alcoba3' : /alcoba 2|hab.*2/i.test(n) ? 'alcoba2' : /alcoba|hab/i.test(n) ? 'alcoba' : /ba[ñn]os?/i.test(n) ? 'bano' : /cocina/i.test(n) ? 'cocina' : /comedor/i.test(n) && !/sala/i.test(n) ? 'comedor' : /balc/i.test(n) ? 'balcon' : 'sala'
const tourOf = t => alcobas(t) >= 3 ? '7HdfG' : alcobas(t) === 2 ? '7c2vV' : '7c2vZ'
// Recorridos virtuales (Kuula) por número de habitaciones
const TOURS = [['1 habitación', '7c2vZ'], ['2 habitaciones', '7c2vV'], ['3 habitaciones', '7HdfG']]
const tourUrl = id => `https://kuula.co/share/collection/${id}?logo=0&info=0&fs=1&vr=1&initload=0&thumbs=1`

const sceneUrl = (t, room) => { const c = tourOf(t), id = (SCENES[c] || {})[room ? sceneKey(room) : 'sala']; return id ? `https://kuula.co/share/${id}/collection/${c}?logo=0&info=0&fs=1&vr=1&thumbs=${innerWidth <= 1024 ? 0 : 1}` : tourUrl(c) }
const IMG_W = window.BM_SIZE[0], IMG_H = window.BM_SIZE[1]   // floors.js: pisos exactos medidos en Blender

// ─── UTILIDADES ─────────────────────────────────────────────────────────────
const $ = id => document.getElementById(id)
const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches
const isMobile = () => window.matchMedia('(max-width: 767.98px)').matches
const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const svgI = n => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`
const cop = v => '$' + Math.round(v).toLocaleString('es-CO')
const waLink = text => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`

document.querySelectorAll('[data-wa]').forEach(a => { a.href = waLink(a.dataset.wa); a.target = '_blank'; a.rel = 'noopener' })

// ─── EL EDIFICIO: pisos interactivos (polígonos exactos de Blender) ─────────
const hero = $('explorer'), stage = $('stage'), svg = $('floorsSvg'), card = $('floorCard'), rail = $('floorRail')
const NS = 'http://www.w3.org/2000/svg'
const polys = []
window.BM_FLOORS.forEach((pts, i) => {
  const n = i + 1, p = document.createElementNS(NS, 'polygon')
  p.setAttribute('points', pts.map(q => q.join(',')).join(' ')); p.dataset.floor = n
  const t = document.createElementNS(NS, 'title'); t.textContent = `Piso ${n}`; p.appendChild(t)
  svg.appendChild(p); polys[n] = p
})
function toScreen(x, y) {   // imagen (cover) → coordenadas de pantalla
  const W = stage.clientWidth, H = stage.clientHeight, s = Math.max(W / IMG_W, H / IMG_H)
  return [(W - IMG_W * s) / 2 + x * s, (H - IMG_H * s) / 2 + y * s]
}
const floorBox = n => { const P = window.BM_FLOORS[n - 1], xs = P.map(q => q[0]), ys = P.map(q => q[1]); return { x0: Math.min(...xs), x1: Math.max(...xs), cy: (Math.min(...ys) + Math.max(...ys)) / 2 } }

let hovered = null, pinned = false, hideT = 0, cardHover = false, lastFloor = 12
function setHover(n) {
  if (n === hovered) return
  if (hovered) polys[hovered].classList.remove('on')
  hovered = n
  rail.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i + 1 === n))
  hero.classList.toggle('picked', !!n && isMobile())
  if (!n) { card.classList.remove('show'); return }
  lastFloor = n; polys[n].classList.add('on')
  const L = level(n), ts = L.types.map(typeById)
  $('fcFloor').textContent = n; $('fcName').textContent = `Piso ${n} de ${N_FLOORS}`; $('fcTag').textContent = L.tag; $('fcBlurb').textContent = L.blurb
  $('fcStats').hidden = !ts.length
  if (ts.length) { $('fcTipos').textContent = ts.length; $('fcMin').textContent = m2(Math.min(...ts.map(t => t.area))).replace(' m²', ''); $('fcMax').textContent = m2(Math.max(...ts.map(t => t.area))).replace(' m²', '') }
  $('fcOpen').textContent = ts.length ? 'Ver apartamentos del piso' : 'Ver planta del piso'
  placeCard(); card.classList.add('show')
}
function placeCard() {
  if (!hovered || isMobile()) { card.style.left = card.style.top = ''; return }
  const b = floorBox(hovered), W = stage.clientWidth, H = stage.clientHeight, cw = 260, ch = card.offsetHeight || 320
  let [x, sy] = toScreen(b.x1 + 28, b.cy)
  if (x + cw > W - 80) x = toScreen(b.x0 - 28, b.cy)[0] - cw
  card.style.left = Math.max(12, Math.min(x, W - cw - 12)) + 'px'
  card.style.top = Math.max(12, Math.min(sy - ch / 2, H - ch - 12)) + 'px'
}
svg.addEventListener('mouseover', e => { const n = +e.target.dataset?.floor; if (!n || !canHover) return; clearTimeout(hideT); pinned = false; setHover(n) })
svg.addEventListener('mouseleave', () => { if (!canHover || pinned) return; hideT = setTimeout(() => !cardHover && setHover(null), 260) })
card.addEventListener('mouseenter', () => { cardHover = true; clearTimeout(hideT) })
card.addEventListener('mouseleave', () => { cardHover = false; if (canHover && !pinned) hideT = setTimeout(() => setHover(null), 260) })
svg.addEventListener('click', e => { const n = +e.target.dataset?.floor; if (n) { pinned = true; clearTimeout(hideT); setHover(n); if (canHover) openViewer({ floor: n }) } else { pinned = false; setHover(null) } })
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
$('fcOpen').addEventListener('click', () => openViewer({ floor: hovered || lastFloor }))
if (!canHover) $('hintText').textContent = 'Toca un piso del edificio'
window.addEventListener('resize', placeCard)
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

// ─── Tarjetas de tipologías ─────────────────────────────────────────────────
const typesEl = $('types')
TYPES.forEach(t => {
  const img = t.render || t.plan, b = alcobas(t)
  const el = document.createElement('article'); el.className = 'type'
  el.innerHTML = `<button class="type-img" type="button" data-open="${t.id}" aria-label="Ver ${t.label} en detalle"><img src="${img}" alt="${t.render ? 'Maqueta' : 'Plano'} de ${t.label}" loading="lazy" class="${t.render ? '' : 'is-plan'}" /></button>
    <span class="type-tag">${b ? b + ' alcobas' : 'Estudio'}</span>
    <div class="type-body"><h3>${t.label}</h3>
    <ul class="specs"><li><b>${m2(t.area)}</b><small>Área</small></li><li><b>${b || 'Estudio'}</b><small>Alcobas</small></li><li><b>${t.banos}</b><small>${t.banos > 1 ? 'Baños' : 'Baño'}</small></li></ul>
    <p class="type-price">${t.rango}</p>
    <button class="btn btn-ghost btn-sm" type="button" data-open="${t.id}">Ver apartamento</button></div>`
  typesEl.appendChild(el)
})
typesEl.addEventListener('click', e => { const b = e.target.closest('[data-open]'); if (b) openViewer({ type: b.dataset.open }) })

// selectores de tipología (simulador y contacto)
TYPES.forEach(t => { $('simTipo').add(new Option(`${t.label} · ${m2(t.area)}`, t.id)); $('fTipo').add(new Option(`${t.label} · ${m2(t.area)}`, t.id)) })
$('fTipo').insertBefore(new Option('Aún no lo sé', ''), $('fTipo').firstChild); $('fTipo').value = ''

// ─── Visor: render con ambientes, maqueta 3D, plano y planta del piso ───────
const vm = $('vm'), vImg = $('vmImg'), vPins = $('vmPins'), v3d = $('vm3d'), vIn = $('vmInside'), vLoad = $('vmLoad')
const MODES = ['render', '3d', 'plan', 'level']
let V = { floor: null, type: null, mode: 'render', last: null }
let mod3d = null
const roomsOf = t => (window.BM_PINS[t.id] || []).map(p => p.n)
const DEFAULT_ROOMS = ['Alcoba', 'Sala y comedor', 'Cocina', 'Baño', 'Balcón']

function openViewer({ floor = null, type = null }) {
  V.last = document.activeElement
  V.floor = floor
  const L = floor ? level(floor) : null
  const ts = L ? L.types : []
  if (type) V.type = type
  else if (ts.length) V.type = (PREFERRED.find(id => ts.includes(id) && typeById(id).render) || PREFERRED.find(id => ts.includes(id)) || ts[0])
  else V.type = null
  vm.hidden = false; document.body.style.overflow = 'hidden'
  render(true)
  $('vmClose').focus()
}
function closeViewer() {
  if (vm.hidden) return
  vm.hidden = true; document.body.style.overflow = ''
  hideInside(); if (mod3d) mod3d.hide()
  if (V.last && V.last.focus) V.last.focus({ preventScroll: true })
}
function render(fresh) {
  const t = V.type ? typeById(V.type) : null, L = V.floor ? level(V.floor) : null
  const chips = $('vmChips')
  chips.hidden = !(L && L.types.length)
  if (!chips.hidden) {
    chips.innerHTML = L.types.map(id => `<button type="button" data-t="${id}" aria-pressed="${id === V.type}">${typeById(id).label}</button>`).join('')
  }
  $('vmElev').hidden = !V.floor
  if (V.floor) { $('vmElevTxt').textContent = `Piso ${V.floor} de ${N_FLOORS}`; $('vmUp').disabled = V.floor >= N_FLOORS; $('vmDown').disabled = V.floor <= 1 }
  $('vmKicker').textContent = L ? L.title : 'Tipología'
  $('vmTitle').textContent = t ? t.label : (L ? L.tag : '')
  $('vmStats').hidden = !t
  $('vmLevelBtn').hidden = !L
  if (t) {
    const b = alcobas(t)
    $('vmArea').textContent = m2(t.area); $('vmHab').textContent = b || 'Estudio'; $('vmBath').textContent = t.banos; $('vmBath').nextElementSibling.textContent = t.banos > 1 ? 'Baños' : 'Baño'
    $('vmPrice').textContent = t.rango
    $('vmDesc').textContent = t.desc
    const rooms = roomsOf(t); const list = rooms.length ? rooms : DEFAULT_ROOMS
    $('vmRooms').innerHTML = list.map(r => `<li><button type="button" data-room="${r}">${svgI('pin')}${r}</button></li>`).join('')
    $('vmRooms').hidden = false
    $('vmWa').href = waLink(`Hola, quiero información del ${t.label.toLowerCase()} (${m2(t.area)}) de ${PROJECT}${V.floor ? ', en el piso ' + V.floor : ''}. ¿Qué disponibilidad y precios hay?`)
    $('vmSim').hidden = false
  } else {
    $('vmDesc').textContent = L ? L.blurb : ''; $('vmPrice').textContent = ''; $('vmRooms').hidden = true; $('vmSim').hidden = true
    $('vmWa').href = waLink(`Hola, quiero información del piso ${V.floor} de ${PROJECT}.`)
  }
  // modos disponibles
  const has = { render: !!(t && t.render) || !!(L && L.render && !t), '3d': !!t, plan: !!t, level: !!L }
  document.querySelectorAll('#vmModes button').forEach(b => b.hidden = !has[b.dataset.mode])
  if (fresh || !has[V.mode]) V.mode = has.render ? 'render' : t ? 'plan' : 'level'
  setMode(V.mode)
}
function setMode(m) {
  V.mode = m; hideInside()
  document.querySelectorAll('#vmModes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m))
  const t = V.type ? typeById(V.type) : null, L = V.floor ? level(V.floor) : null
  vPins.hidden = true; v3d.hidden = true; vImg.hidden = false; vLoad.hidden = true
  if (mod3d) mod3d.hide()
  vm.classList.toggle('is3d', m === '3d')
  let src, alt
  if (m === 'render') { src = t ? t.render : L.render; alt = t ? `Maqueta de ${t.label} con sus ambientes` : `Maqueta del ${L.title}` }
  else if (m === 'plan') { src = t.plan; alt = `Plano de ${t.label}, ${m2(t.area)}` }
  else if (m === 'level') { src = L.plan; alt = `Planta del ${L.title}` }
  if (m === '3d') {
    vImg.hidden = true; v3d.hidden = false; vLoad.hidden = false; vLoad.textContent = 'Cargando maqueta 3D…'
    const mine = ++V.n3 || (V.n3 = 1), cur = V.type
    import('./visor3d.js').then(async mod => {
      mod3d = mod
      if (vm.hidden || V.mode !== '3d' || cur !== V.type) return
      await mod.show(v3d, t.model, { reduceMotion: reduce(), onZoomIn: () => openInside(t) })
      vLoad.hidden = true
    }).catch(() => { if (V.mode === '3d') { vLoad.hidden = true; setMode('plan'); toast('La maqueta 3D no se pudo cargar; te mostramos el plano.') } })
    return
  }
  vImg.alt = alt
  vImg.classList.toggle('fit-plan', m !== 'render')
  vImg.onload = () => placePins()
  vImg.src = src
  if (vImg.complete) placePins()
  if (m === 'render' && t) {
    const pins = window.BM_PINS[t.id] || []
    vPins.innerHTML = pins.map((p, i) => `<button type="button" class="vpin" data-room="${p.n}" style="--i:${i}" aria-label="Entrar a ${p.n} en 360°"><span>${p.n}</span></button>`).join('')
    vPins.hidden = !pins.length
  }
}
function placePins() {
  if (vPins.hidden || !vImg.naturalWidth) return
  const W = vImg.parentElement.clientWidth, H = vImg.parentElement.clientHeight, w = vImg.naturalWidth, h = vImg.naturalHeight
  const s = Math.min(W / w, H / h), ow = (W - w * s) / 2, oh = (H - h * s) / 2
  const pins = window.BM_PINS[V.type] || []
  vPins.querySelectorAll('.vpin').forEach((el, i) => { el.style.left = ow + pins[i].x * w * s + 'px'; el.style.top = oh + pins[i].y * h * s + 'px' })
}
window.addEventListener('resize', placePins)
function openInside(t, room) {
  const f = vIn.querySelector('iframe'); f.src = sceneUrl(t, room)
  $('vmInTag').textContent = `${t.label}${room ? ' · ' + room : ''} · arrastra para mirar`
  const list = roomsOf(t).length ? roomsOf(t) : DEFAULT_ROOMS
  $('vmInRooms').innerHTML = list.map(r => `<button type="button" data-room="${r}" aria-pressed="${r === room}">${r}</button>`).join('')
  vIn.hidden = false; $('vmInClose').focus()
}
function hideInside() { if (vIn.hidden) return; vIn.hidden = true; vIn.querySelector('iframe').removeAttribute('src') }
$('vmInClose').addEventListener('click', () => { hideInside(); $('vmClose').focus() })
$('vmInRooms').addEventListener('click', e => { const b = e.target.closest('[data-room]'); if (b) openInside(typeById(V.type), b.dataset.room) })
vPins.addEventListener('click', e => { const b = e.target.closest('[data-room]'); if (b) openInside(typeById(V.type), b.dataset.room) })
$('vmRooms').addEventListener('click', e => { const b = e.target.closest('[data-room]'); if (b) openInside(typeById(V.type), b.dataset.room) })
$('vmModes').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setMode(b.dataset.mode) })
$('vmChips').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) { V.type = b.dataset.t; render(true) } })
$('vmUp').addEventListener('click', () => { if (V.floor < N_FLOORS) { V.floor++; fixType(); render(true) } })
$('vmDown').addEventListener('click', () => { if (V.floor > 1) { V.floor--; fixType(); render(true) } })
function fixType() { const ts = level(V.floor).types; if (!ts.length) V.type = null; else if (!ts.includes(V.type)) V.type = PREFERRED.find(id => ts.includes(id)) || ts[0] }
$('vmClose').addEventListener('click', closeViewer)
$('vmSim').addEventListener('click', () => { const id = V.type; closeViewer(); $('simTipo').value = id; $('simValor').value = VALOR_DEFECTO[typeById(id).rango]; simulate(); $('simulador').scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth' }) })
vm.addEventListener('mousedown', e => { if (e.target === vm) closeViewer() })
vm.addEventListener('keydown', e => {   // Esc cierra; Tab queda dentro del visor
  if (e.key === 'Escape') { e.stopPropagation(); if (!vIn.hidden) { hideInside(); $('vmClose').focus() } else closeViewer(); return }
  if (e.key !== 'Tab') return
  const f = [...vm.querySelectorAll('button:not([hidden]):not([disabled]),a[href],iframe')].filter(el => el.offsetParent !== null)
  if (!f.length) return
  const first = f[0], last = f[f.length - 1]
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
})
function toast(msg) { const t = document.createElement('p'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg; vm.appendChild(t); setTimeout(() => t.remove(), 4200) }

// zonas comunes: carrusel
const zr = $('zonaRail')
$('zonaPrev').addEventListener('click', () => zr.scrollBy({ left: -zr.clientWidth * .8, behavior: reduce() ? 'auto' : 'smooth' }))
$('zonaNext').addEventListener('click', () => zr.scrollBy({ left: zr.clientWidth * .8, behavior: reduce() ? 'auto' : 'smooth' }))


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
$('simTipo').addEventListener('change', () => { $('simValor').value = VALOR_DEFECTO[typeById($('simTipo').value).rango]; simulate() })
$('simTipo').value = '6'; $('simValor').value = VALOR_DEFECTO[typeById('6').rango]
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
  $('simWhats').href = waLink(`Hola, hice esta simulación en ${PROJECT}:\n• Valor: ${cop(precio)}\n• Separación: ${cop(sep)}\n• Cuota inicial ${pct} %: ${cop(ini)}, en ${meses} cuotas de ${cop(mensual)}\n• Saldo a financiar: ${cop(saldo)} (cuota estimada ${cop(cuota)}/mes a ${$('simPlazo').value} años)\n¿Me pueden asesorar?`.replace('Hola,', `Hola, me interesa el ${typeById($('simTipo').value).label}.`))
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
  window.open(waLink(`Hola, soy ${f.get('nombre')} (${f.get('tel')}). Mi correo es ${f.get('correo')}. Quiero recibir información de ${PROJECT}${f.get('tipo') ? ' (' + typeById(f.get('tipo')).label + ')' : ''}. Mi presupuesto de inversión: ${f.get('presupuesto')}.`), '_blank', 'noopener')
  try { localStorage.removeItem(DRAFT) } catch (_) {}
})

// ─── Menú, sección activa y botón flotante ──────────────────────────────────
const nav = $('nav'), menuBtn = $('menuBtn')
const setMenuIcon = open => { menuBtn.innerHTML = svgI(open ? 'close' : 'menu') }
function toggleMenu(open) { nav.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', open); menuBtn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú'); setMenuIcon(open); if (!open) menuBtn.focus({ preventScroll: true }) }
menuBtn.addEventListener('click', () => toggleMenu(!nav.classList.contains('open')))
$('navLinks').addEventListener('click', e => { if (e.target.closest('a') && nav.classList.contains('open')) { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', false); setMenuIcon(false); menuBtn.setAttribute('aria-label', 'Abrir menú') } })
window.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || !vm.hidden) return
  if (nav.classList.contains('open')) return toggleMenu(false)
  if (hovered && pinned && vm.hidden) { pinned = false; setHover(null) }
})
const spy = { proyecto: 'proyecto', frente: 'proyecto', invertir: 'invertir', apartamentos: 'apartamentos', interiores: 'interiores', recorrido: 'recorrido', amenidades: 'amenidades', ubicacion: 'amenidades', simulador: 'simulador', contacto: 'simulador' }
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
setTimeout(() => TYPES.forEach(t => { const i = new Image(); i.src = t.render || t.plan }), 2500)
})()
