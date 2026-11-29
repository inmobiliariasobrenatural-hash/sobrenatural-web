// ════════════════════════════════════════════════════════════════════════════
//  Torre Sierra Mar — landing 3D interactiva
//  Torre de noche → pasa el cursor por los pisos → clic → maqueta 3D amoblada.
//  Todo el 3D se genera por código (Three.js), sin modelos externos.
// ════════════════════════════════════════════════════════════════════════════
import * as THREE from 'three'
import { OrbitControls } from './vendor/OrbitControls.js'

// ─── CONFIGURACIÓN EDITABLE ─────────────────────────────────────────────────
const WHATSAPP = '573004994252'
const PROJECT  = 'Torre Sierra Mar'
const N_FLOORS = 20

// Tipologías (precio base en millones de COP; sube 1,2 % por piso)
const TYPES = {
  A:  { label: 'Tipo A', floors: [1, 15], area: 142, beds: 3, baths: 3, base: 980,
        desc: 'Sala y comedor abiertos hacia el balcón corrido, cocina con isla y tres alcobas con baño.' },
  B:  { label: 'Tipo B', floors: [16, 19], area: 168, beds: 3, baths: 3, base: 1290,
        desc: 'Pisos altos con estudio independiente, vista despejada a la bahía y acabados premium.' },
  PH: { label: 'Penthouse', floors: [20, 20], area: 260, beds: 3, baths: 4, base: 2450,
        desc: 'Último nivel con terraza privada, piscina propia, pérgola y estudio. Solo hay uno.' },
}
const SOLD = new Set([2, 4, 7, 9, 12])
const HOLD = new Set([5, 14])

const typeOf = n => (n >= 20 ? 'PH' : n >= 16 ? 'B' : 'A')
const statusOf = n => (SOLD.has(n) ? 'sold' : HOLD.has(n) ? 'hold' : 'ok')
const STATUS_TXT = { ok: 'Disponible', hold: 'Reservado', sold: 'Vendido' }
const priceOf = n => Math.round(TYPES[typeOf(n)].base * (1 + (n - TYPES[typeOf(n)].floors[0]) * 0.012) / 10) * 10
const money = m => '$' + m.toLocaleString('es-CO') + ' millones'
const aptName = n => (n === 20 ? 'Penthouse 2001' : `Apartamento ${n}01`)

// ─── UTILIDADES ─────────────────────────────────────────────────────────────
const $ = id => document.getElementById(id)
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const lerp = (a, b, k) => a + (b - a) * k
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const easeOut = t => 1 - Math.pow(1 - t, 3)
const easeBack = t => { const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2) }
const isMobile = () => window.matchMedia('(max-width: 640px)').matches
const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches
const wait = ms => new Promise(r => setTimeout(r, ms))

const tweens = []
function tween({ dur = 800, delay = 0, ease = easeInOut, update, done }) {
  return new Promise(res => tweens.push({ t0: performance.now() + delay, dur, ease, update, done: () => { done?.(); res() } }))
}
function runTweens(now) {
  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i]; const p = (now - tw.t0) / tw.dur
    if (p < 0) continue
    tw.update(tw.ease(clamp(p, 0, 1)))
    if (p >= 1) { tweens.splice(i, 1); tw.done() }
  }
}

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  return t
}

// ─── RENDERER ───────────────────────────────────────────────────────────────
const canvas = $('scene')
const hero = document.querySelector('.hero')
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.outputColorSpace = THREE.SRGBColorSpace
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.05
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap

// ════════════════════════════════════════════════════════════════════════════
//  ESCENA 1 · TORRE DE NOCHE
// ════════════════════════════════════════════════════════════════════════════
const tower = new THREE.Scene()
const W = 22, D = 15, FH = 3.2, PODIUM = 9, CROWN = 5
const TOP = PODIUM + N_FLOORS * FH
const HT = TOP + CROWN

tower.background = canvasTex(4, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h)
  gr.addColorStop(0, '#04060d'); gr.addColorStop(0.45, '#0e1328'); gr.addColorStop(0.72, '#262646')
  gr.addColorStop(0.86, '#5b3f5e'); gr.addColorStop(0.95, '#b06a55'); gr.addColorStop(1, '#d9905e')
  g.fillStyle = gr; g.fillRect(0, 0, w, h)
})
tower.fog = new THREE.Fog('#1b1b36', 160, 1150)

const tCam = new THREE.PerspectiveCamera(30, 1, 1, 3000)

tower.add(new THREE.HemisphereLight('#8796d6', '#20160f', 0.55))
const moon = new THREE.DirectionalLight('#a9b8ff', 0.7); moon.position.set(-200, 260, -180); tower.add(moon)
const cityGlow = new THREE.DirectionalLight('#ffb07a', 0.35); cityGlow.position.set(120, 30, 200); tower.add(cityGlow)
for (const sx of [-1, 1]) {
  const s = new THREE.SpotLight('#ffbf80', 3.2, 0, 0.32, 0.9, 0)
  s.position.set(sx * 9, 1, D / 2 + 16); s.target.position.set(sx * 5, TOP * 0.75, 0)
  tower.add(s, s.target)
}

// Ventanas de cada piso: textura con habitaciones encendidas
function floorTexture(n) {
  const r = rng(n * 977 + 3)
  return canvasTex(1024, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h)
    gr.addColorStop(0, '#0b1322'); gr.addColorStop(0.5, '#16213a'); gr.addColorStop(1, '#0d1426')
    g.fillStyle = gr; g.fillRect(0, 0, w, h)
    const bays = 16, bw = w / bays
    let x = 0
    while (x < bays) {
      const span = 1 + Math.floor(r() * 4)
      const lit = r() < (statusOf(n) === 'sold' ? 0.75 : 0.5)
      if (lit) {
        const warm = r() < 0.85
        const lg = g.createLinearGradient(0, 0, 0, h)
        lg.addColorStop(0, warm ? '#ffcf8f' : '#cfe0ff'); lg.addColorStop(1, warm ? '#e58b45' : '#7d9bd6')
        g.globalAlpha = 0.55 + r() * 0.45; g.fillStyle = lg
        g.fillRect(x * bw, 8, span * bw, h - 8)
        g.globalAlpha = 0.5; g.fillStyle = '#3a2416'
        for (let k = 0; k < span; k++) if (r() < 0.6) g.fillRect((x + k + 0.2 + r() * 0.4) * bw, h - 30 - r() * 22, bw * (0.25 + r() * 0.35), 60)
        g.globalAlpha = 1
      }
      x += span
    }
    g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(0, 0, w, 10)
    g.fillStyle = '#05080f'
    for (let i = 0; i <= bays; i++) g.fillRect(i * bw - 2, 0, 4, h)
  })
}

const slabMat = new THREE.MeshStandardMaterial({ color: '#c9bfae', roughness: 0.85 })
const railMat = new THREE.MeshStandardMaterial({ color: '#a9c2d9', transparent: true, opacity: 0.22, roughness: 0.1, depthWrite: false })
const stripMat = new THREE.MeshBasicMaterial({ color: '#ffd7a0' })
const hitMat = new THREE.MeshBasicMaterial({ visible: false })
const floors = [] // index = número de piso
const hitboxes = []
const finPositions = []

for (let n = 1; n <= N_FLOORS; n++) {
  const y = PODIUM + (n - 1) * FH
  const g = new THREE.Group(); g.position.y = y; tower.add(g)
  const tex = floorTexture(n)
  const glassMat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 0, roughness: 0.2, metalness: 0.35 })
  const ph = n === 20
  const gw = ph ? W - 5 : W
  const glass = new THREE.Mesh(new THREE.BoxGeometry(gw, FH - 0.35, D), glassMat)
  glass.position.set(ph ? -2.5 : 0, 0.35 + (FH - 0.35) / 2, 0); g.add(glass)
  const slab = new THREE.Mesh(new THREE.BoxGeometry(W + 2.6, 0.35, D + 2.6), slabMat)
  slab.position.y = 0.175; g.add(slab)
  // perfiles de luz bajo la losa
  const s1 = new THREE.Mesh(new THREE.BoxGeometry(W + 2.6, 0.06, 0.06), stripMat); s1.position.set(0, 0.02, D / 2 + 1.3); g.add(s1)
  for (const sx of [-1, 1]) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, D + 2.6), stripMat); s.position.set(sx * (W / 2 + 1.3), 0.02, 0); g.add(s) }
  // barandas de vidrio
  const rf = new THREE.Mesh(new THREE.BoxGeometry(W + 2.6, 1.05, 0.05), railMat); rf.position.set(0, 0.35 + 0.52, D / 2 + 1.28); g.add(rf)
  for (const sx of [-1, 1]) { const rs = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.05, D + 2.6), railMat); rs.position.set(sx * (W / 2 + 1.28), 0.87, 0); g.add(rs) }
  if (ph) { // piscina del penthouse sobre la terraza
    const pool = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.05, 9), new THREE.MeshBasicMaterial({ color: '#46c7e6' }))
    pool.position.set(W / 2 - 2.2, 0.4, 0); g.add(pool)
  }
  // celosía de madera (fachada frontal y laterales)
  for (let fx = -W / 2 - 1.2; fx <= W / 2 + 1.25; fx += 2.2) finPositions.push([fx, y, D / 2 + 1.42, 0])
  for (let fz = -D / 2 - 0.6; fz <= D / 2 + 0.7; fz += 2.6) for (const sx of [-1, 1]) finPositions.push([sx * (W / 2 + 1.42), y, fz, Math.PI / 2])

  const hit = new THREE.Mesh(new THREE.BoxGeometry(W + 3, FH, D + 3), hitMat)
  hit.position.y = FH / 2; hit.userData.floor = n; g.add(hit); hitboxes.push(hit)
  floors[n] = { n, y, g, glassMat, k: 0, target: 0.85 }
}
{ // celosía instanciada
  const fin = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, FH - 0.35, 0.55), new THREE.MeshStandardMaterial({ color: '#7d5639', roughness: 0.75 }), finPositions.length)
  const m = new THREE.Matrix4(), q = new THREE.Quaternion()
  finPositions.forEach(([x, y, z, ry], i) => { q.setFromEuler(new THREE.Euler(0, ry, 0)); m.compose(new THREE.Vector3(x, y + 0.35 + (FH - 0.35) / 2, z), q, new THREE.Vector3(1, 1, 1)); fin.setMatrixAt(i, m) })
  tower.add(fin)
}

// Basamento (lobby + piscina comunal) y remate
{
  const lobbyTex = canvasTex(1024, 256, (g, w, h) => {
    g.fillStyle = '#1b1510'; g.fillRect(0, 0, w, h)
    const lg = g.createLinearGradient(0, 0, 0, h); lg.addColorStop(0, '#ffe0b0'); lg.addColorStop(1, '#d98a4a')
    g.fillStyle = lg; g.fillRect(30, 60, w - 60, h - 60)
    g.fillStyle = '#2a1a10'; for (let i = 0; i < 12; i++) g.fillRect(30 + i * ((w - 60) / 12), 60, 5, h)
    g.fillStyle = 'rgba(40,25,15,.6)'; g.fillRect(w * 0.42, h - 70, 60, 70); g.fillRect(w * 0.6, h - 64, 26, 64)
  })
  const podMat = new THREE.MeshStandardMaterial({ map: lobbyTex, emissiveMap: lobbyTex, emissive: '#ffffff', emissiveIntensity: 0.9, roughness: 0.5 })
  const stone = new THREE.MeshStandardMaterial({ color: '#8f8576', roughness: 0.9 })
  const pod = new THREE.Mesh(new THREE.BoxGeometry(W + 14, PODIUM - 0.6, D + 10), [stone, stone, stone, stone, podMat, stone])
  pod.position.y = (PODIUM - 0.6) / 2; tower.add(pod)
  const cap = new THREE.Mesh(new THREE.BoxGeometry(W + 15, 0.6, D + 11), slabMat); cap.position.y = PODIUM - 0.3; tower.add(cap)
  const pool = new THREE.Mesh(new THREE.BoxGeometry(W + 10, 0.05, 3.4), new THREE.MeshBasicMaterial({ color: '#3fb6d8' }))
  pool.position.set(0, PODIUM + 0.03, D / 2 + 3.4); tower.add(pool)
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(12, 0.3, 4), slabMat); canopy.position.set(0, 4.2, D / 2 + 7); tower.add(canopy)
  const cl = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.05, 3.6), stripMat); cl.position.set(0, 4.03, D / 2 + 7); tower.add(cl)
  // remate: cubierta + pérgola
  const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 2.6, 0.5, D + 2.6), slabMat); roof.position.y = TOP + 0.25; tower.add(roof)
  const frameMat = new THREE.MeshStandardMaterial({ color: '#cfc5b3', roughness: 0.8 })
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.6, CROWN, 0.6), frameMat); p.position.set(sx * (W / 2 + 0.8), TOP + CROWN / 2, sz * (D / 2 + 0.8)); tower.add(p)
  }
  const top = new THREE.Mesh(new THREE.BoxGeometry(W + 2.8, 0.5, D + 2.8), frameMat); top.position.y = TOP + CROWN; tower.add(top)
  for (let x = -W / 2; x <= W / 2; x += 1.4) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.3, D + 2), frameMat); b.position.set(x, TOP + CROWN - 0.35, 0); tower.add(b) }
  const beacon = new THREE.Mesh(new THREE.BoxGeometry(W + 2.8, 0.06, 0.06), stripMat); beacon.position.set(0, TOP + CROWN - 0.28, D / 2 + 1.4); tower.add(beacon)
}

// Ciudad alrededor, montañas, estrellas, luna
{
  const r = rng(42)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ color: '#0b0d16', roughness: 1 }))
  ground.rotation.x = -Math.PI / 2; tower.add(ground)

  const winTex = [0, 1, 2].map(s => canvasTex(128, 256, (g, w, h) => {
    const rr = rng(s * 31 + 7); g.fillStyle = '#0d111b'; g.fillRect(0, 0, w, h)
    for (let y = 0; y < 24; y++) for (let x = 0; x < 8; x++) {
      if (rr() < 0.3) { g.fillStyle = rr() < 0.8 ? `hsl(${32 + rr() * 12},90%,${55 + rr() * 20}%)` : '#b9c9ff'; g.globalAlpha = 0.5 + rr() * 0.5 }
      else { g.fillStyle = '#18202f'; g.globalAlpha = 1 }
      g.fillRect(x * 16 + 3, y * 10.6 + 2, 10, 6.5)
    }
  }))
  const roofMat = new THREE.MeshStandardMaterial({ color: '#10131c', roughness: 1 })
  const box = new THREE.BoxGeometry(1, 1, 1)
  for (let i = 0; i < 110; i++) {
    const ang = r() * Math.PI * 2, rad = 45 + r() * 300
    const x = Math.cos(ang) * rad, z = Math.sin(ang) * rad
    const front = z > 18 && Math.abs(x) < 120
    const h = front ? 4 + r() * 8 : 8 + r() * (rad < 120 ? 38 : 60)
    const w = 10 + r() * 18, d = 10 + r() * 16
    const t = winTex[i % 3].clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 24, h / 32); t.needsUpdate = true
    const side = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: 0.55, roughness: 0.8 })
    const b = new THREE.Mesh(box, [side, side, roofMat, roofMat, side, side])
    b.scale.set(w, h, d); b.position.set(x, h / 2, z); b.rotation.y = r() * 0.4; tower.add(b)
  }
  // árboles del basamento
  const trees = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.6, 0), new THREE.MeshStandardMaterial({ color: '#1d2a1a', flatShading: true }), 26)
  const m = new THREE.Matrix4()
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2; m.makeTranslation(Math.cos(a) * 26, 1.8, Math.sin(a) * 21 + 2); trees.setMatrixAt(i, m) }
  tower.add(trees)

  // luces de calle
  const glow = canvasTex(64, 64, (g) => { const rg = g.createRadialGradient(32, 32, 0, 32, 32, 32); rg.addColorStop(0, 'rgba(255,220,160,1)'); rg.addColorStop(0.25, 'rgba(255,190,120,.5)'); rg.addColorStop(1, 'rgba(255,170,90,0)'); g.fillStyle = rg; g.fillRect(0, 0, 64, 64) })
  const pts = []
  for (let x = -500; x <= 500; x += 14) { pts.push(x, 6, 34, x, 6, -46) }
  for (let z = -500; z <= 120; z += 14) { pts.push(-42, 6, z, 46, 6, z) }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
  tower.add(new THREE.Points(pg, new THREE.PointsMaterial({ map: glow, size: 9, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: '#ffffff' })))

  // Sierra Nevada (capas)
  const layers = [[-620, '#1a1a34', 150, 40], [-820, '#151530', 230, 70], [-1000, '#12122a', 300, 120]]
  layers.forEach(([z, col, amp, base], li) => {
    const rr = rng(li * 99 + 5), s = new THREE.Shape(); s.moveTo(-1800, -10)
    let y = base; for (let x = -1800; x <= 1800; x += 50) { y = clamp(y + (rr() - 0.5) * amp * 0.5, base * 0.4, base + amp); s.lineTo(x, y) }
    s.lineTo(1800, -10)
    const mtn = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: col }))
    mtn.position.z = z; tower.add(mtn)
  })

  const sp = []; for (let i = 0; i < 900; i++) { const a = r() * Math.PI * 2, e = 0.15 + r() * 1.3; sp.push(Math.cos(a) * Math.cos(e) * 1400, Math.sin(e) * 1400, Math.sin(a) * Math.cos(e) * 1400) }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3))
  tower.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: '#dfe6ff', size: 1.4, sizeAttenuation: false, fog: false })))

  const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(16, 24, 16), new THREE.MeshBasicMaterial({ color: '#f4ecd6', fog: false }))
  moonMesh.position.set(-420, 470, -1100); tower.add(moonMesh)
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#c8d4ff', transparent: true, opacity: 0.45, depthWrite: false, fog: false }))
  halo.scale.set(160, 160, 1); halo.position.copy(moonMesh.position); tower.add(halo)
}

// Marco de resaltado
const hl = new THREE.Group(); hl.visible = false; tower.add(hl)
{
  const geo = new THREE.BoxGeometry(W + 2.9, FH + 0.05, D + 2.9)
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: '#f1c27a' }))
  const veil = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#f1c27a', transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending }))
  edges.position.y = veil.position.y = FH / 2
  hl.add(edges, veil)
}

// ─── Cámara de la torre (encuadre + deriva suave) ───────────────────────────
const view = { w: 1, h: 1 }
const camRig = { az: 0.5, el: -0.02, dist: 160, look: new THREE.Vector3(0, HT * 0.5, 0), zoom: 0, zoomY: 0 }
const mouse = { x: 0, y: 0, sx: 0, sy: 0 }

function fitTower() {
  const aspect = view.w / view.h
  tCam.fov = aspect < 0.8 ? 42 : 30
  tCam.aspect = aspect
  const fill = aspect < 0.8 ? 0.58 : 0.84
  const vDist = (HT / 2) / Math.tan(THREE.MathUtils.degToRad(tCam.fov / 2)) / fill
  const hDist = ((W + 30) / 2) / (Math.tan(THREE.MathUtils.degToRad(tCam.fov / 2)) * aspect) / 0.9
  camRig.dist = Math.max(vDist, hDist)
  // desplaza la torre: a la derecha en escritorio, hacia abajo en móvil
  if (aspect < 0.8) tCam.setViewOffset(view.w, view.h, 0, -view.h * 0.17, view.w, view.h)
  else tCam.setViewOffset(view.w, view.h, -view.w * 0.14, 0, view.w, view.h)
  tCam.updateProjectionMatrix()
}

function updateTowerCam(t) {
  mouse.sx = lerp(mouse.sx, mouse.x, 0.04); mouse.sy = lerp(mouse.sy, mouse.y, 0.04)
  const az = camRig.az + Math.sin(t * 0.00012) * 0.1 + mouse.sx * 0.12
  const el = camRig.el + mouse.sy * 0.05
  const base = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(camRig.dist).add(camRig.look)
  if (camRig.zoom > 0) {
    const fy = camRig.zoomY + FH / 2
    const close = new THREE.Vector3(Math.sin(az) * 46, fy + 4, Math.cos(az) * 46)
    base.lerp(close, camRig.zoom)
    tCam.position.copy(base); tCam.lookAt(lerp(0, 0, 0), lerp(camRig.look.y, fy, camRig.zoom), 0)
  } else { tCam.position.copy(base); tCam.lookAt(camRig.look) }
}

// ════════════════════════════════════════════════════════════════════════════
//  ESCENA 2 · MAQUETA DEL APARTAMENTO
// ════════════════════════════════════════════════════════════════════════════
const apt = new THREE.Scene()
apt.background = new THREE.Color('#0f1424')
const aCam = new THREE.PerspectiveCamera(35, 1, 0.1, 400)
const controls = new OrbitControls(aCam, canvas)
controls.enableDamping = true; controls.dampingFactor = 0.08
controls.minDistance = 7; controls.maxDistance = 60
controls.maxPolarAngle = 1.32; controls.enablePan = false
controls.enabled = false
canvas.style.touchAction = 'pan-y'

apt.add(new THREE.HemisphereLight('#fff6ea', '#3b3127', 1.15))
const sun = new THREE.DirectionalLight('#ffe4c2', 2.2)
sun.position.set(14, 24, 12); sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02
Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 70 })
apt.add(sun)
const fill = new THREE.DirectionalLight('#9fb4ff', 0.45); fill.position.set(-16, 10, -8); apt.add(fill)
{ // pedestal tipo maqueta
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(19, 19.4, 0.6, 72), new THREE.MeshStandardMaterial({ color: '#1a2035', roughness: 0.6 }))
  ped.position.y = -0.95; ped.receiveShadow = true; apt.add(ped)
  const ring = new THREE.Mesh(new THREE.TorusGeometry(19.2, 0.04, 6, 120), new THREE.MeshBasicMaterial({ color: '#e8b96a' }))
  ring.rotation.x = Math.PI / 2; ring.position.y = -0.64; apt.add(ring)
}

// Materiales de la maqueta
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o })
const MAT = {
  wall: M('#f3eee6', { roughness: 0.95 }), cap: M('#2b2622'), slab: M('#e6dfd2'),
  oak: M('#b98a5c', { roughness: 0.7 }), oakDark: M('#7a5537'), walnut: M('#5a4030'),
  tile: M('#dcd7cf', { roughness: 0.4 }), stone: M('#cfc7ba', { roughness: 0.5 }), deck: M('#8c6a4b'),
  fabric: M('#e8dfcf'), fabric2: M('#c9b89e'), olive: M('#8d9a72'), sage: M('#a7b39a'), rust: M('#b5714b'),
  white: M('#fbfaf7', { roughness: 0.35 }), black: M('#1d1d1f', { roughness: 0.4 }), metal: M('#a7a9ab', { metalness: 0.6, roughness: 0.35 }),
  rug: M('#d8ccb6', { roughness: 1 }), rug2: M('#b9a990', { roughness: 1 }),
  leaf: M('#4e6b3b', { flatShading: true }), leaf2: M('#6b8a4a', { flatShading: true }), pot: M('#c4a487'),
  glass: new THREE.MeshStandardMaterial({ color: '#bcd6e6', transparent: true, opacity: 0.18, roughness: 0.05, depthWrite: false }),
  frame: M('#2e2b28', { roughness: 0.5 }),
  lamp: new THREE.MeshStandardMaterial({ color: '#fff1d6', emissive: '#ffd8a0', emissiveIntensity: 1.4 }),
  water: new THREE.MeshStandardMaterial({ color: '#3fb8d6', emissive: '#1a7fa0', emissiveIntensity: 0.5, roughness: 0.05, transparent: true, opacity: 0.9 }),
  screen: new THREE.MeshStandardMaterial({ color: '#0d0f14', emissive: '#1b2a48', emissiveIntensity: 0.6, roughness: 0.2 }),
}
const WALL_H = 2.7, T = 0.15

function buildApartment(type) {
  const root = new THREE.Group()
  const walls = [], props = []
  const ph = type === 'PH', study = type !== 'A'
  const X0 = -9, X1 = ph ? 15 : 9, Z0 = -5, Z1 = 7

  const add = (parent, geo, mat, x, y, z, ry = 0) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry
    m.castShadow = mat !== MAT.glass && mat !== MAT.water; m.receiveShadow = true; parent.add(m); return m
  }
  const B = (p, w, h, d, mat, x, y, z, ry) => add(p, new THREE.BoxGeometry(w, h, d), mat, x, y + h / 2, z, ry)
  const C = (p, rt, rb, h, mat, x, y, z, seg = 20) => add(p, new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y + h / 2, z)
  // un "prop" es un grupo de muebles que aparece con animación
  const prop = (x, z, ry = 0) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; root.add(g); props.push(g); return g }

  // losa y pisos por ambiente
  B(root, X1 - X0 + 0.6, 0.5, Z1 - Z0 + 0.6, MAT.slab, (X0 + X1) / 2, -0.5, (Z0 + Z1) / 2)
  const floorRect = (x0, x1, z0, z1, mat) => B(root, x1 - x0, 0.04, z1 - z0, mat, (x0 + x1) / 2, 0, (z0 + z1) / 2)
  floorRect(-9, 9, 0, 5, MAT.oak)
  floorRect(-9, -3.6, -5, 0, MAT.oak); floorRect(-1.2, 3, -5, 0, MAT.oak); floorRect(5, 9, -5, 0, MAT.oak)
  floorRect(-3.6, -1.2, -5, 0, MAT.tile); floorRect(3, 5, -5, 0, MAT.tile)
  floorRect(4.4, 9, 0, 1.2, MAT.stone)
  floorRect(-9, 9, 5, 7, MAT.deck)
  if (ph) floorRect(9, 15, -5, 7, MAT.deck)

  // muros (con remate oscuro tipo corte de maqueta)
  const wall = (x0, z0, x1, z1, h = WALL_H) => {
    const len = Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0))
    if (len < 0.05) return
    const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0)
    const g = new THREE.Group(); g.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); root.add(g)
    B(g, alongX ? len + T : T, h, alongX ? T : len + T, MAT.wall, 0, 0, 0)
    B(g, alongX ? len + T : T, 0.03, alongX ? T : len + T, MAT.cap, 0, h, 0)
    walls.push(g)
  }
  const wallLine = (axis, fixed, a0, a1, gaps = []) => {
    let a = a0
    for (const [g0, g1] of [...gaps, [a1, a1]]) {
      if (axis === 'x') wall(a, fixed, g0, fixed); else wall(fixed, a, fixed, g0)
      a = g1
    }
  }
  wallLine('x', -5, -9, 9)
  wallLine('z', -9, -5, 0)
  wallLine('z', 9, -5, 0)
  wallLine('x', 0, -9, 9, [[-5.6, -4.65], [1.7, 2.65], [3.4, 4.3], [5.4, 6.3]])
  wallLine('z', -3.6, -5, 0, [[-1.7, -0.8]])
  wallLine('z', -1.2, -5, 0)
  wallLine('z', 3, -5, 0)
  wallLine('z', 5, -5, 0)

  // ventanales (fachada sur y laterales delanteras)
  const glassLine = (x0, z0, x1, z1, posts = true) => {
    const len = Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0)), alongX = Math.abs(x1 - x0) > 0.01
    const g = new THREE.Group(); g.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); root.add(g); walls.push(g)
    B(g, alongX ? len : 0.04, WALL_H, alongX ? 0.04 : len, MAT.glass, 0, 0, 0)
    B(g, alongX ? len : 0.08, 0.06, alongX ? 0.08 : len, MAT.frame, 0, WALL_H - 0.06, 0)
    if (posts) { const n = Math.round(len / 2.25); for (let i = 0; i <= n; i++) { const o = -len / 2 + (i * len) / n; B(g, 0.07, WALL_H, 0.07, MAT.frame, alongX ? o : 0, 0, alongX ? 0 : o) } }
  }
  glassLine(-9, 5, 9, 5); glassLine(-9, 0, -9, 5)
  if (ph) glassLine(9, 0, 9, 5); else glassLine(9, 0, 9, 5)

  // baranda del balcón / terraza
  const rail = (x0, z0, x1, z1) => {
    const len = Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0)), alongX = Math.abs(x1 - x0) > 0.01
    const g = new THREE.Group(); g.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); root.add(g); walls.push(g)
    B(g, alongX ? len : 0.03, 1.05, alongX ? 0.03 : len, MAT.glass, 0, 0, 0)
    B(g, alongX ? len : 0.06, 0.05, alongX ? 0.06 : len, MAT.frame, 0, 1.05, 0)
  }
  rail(-9, 7, X1, 7); rail(-9, 5, -9, 7)
  if (ph) { rail(15, -5, 15, 7); rail(9, -5, 15, -5) } else rail(9, 5, 9, 7)

  // ── Mobiliario ──
  const plant = (x, z, s = 1, tall = false) => {
    const g = prop(x, z)
    C(g, 0.24 * s, 0.18 * s, 0.42 * s, MAT.pot, 0, 0, 0)
    if (tall) { C(g, 0.03, 0.03, 1.1 * s, MAT.walnut, 0, 0.4 * s, 0, 6); [[0, 1.6, 0, 0.5], [0.2, 1.25, 0.1, 0.38], [-0.18, 1.35, -0.1, 0.34]].forEach(([a, b, c, r]) => add(g, new THREE.IcosahedronGeometry(r * s, 0), MAT.leaf, a * s, b * s, c * s)) }
    else { add(g, new THREE.IcosahedronGeometry(0.42 * s, 1), MAT.leaf2, 0, 0.72 * s, 0); add(g, new THREE.IcosahedronGeometry(0.3 * s, 0), MAT.leaf, 0.15 * s, 0.95 * s, 0.05) }
    return g
  }
  const sofa = (x, z, ry, len = 3, mat = MAT.fabric) => {
    const g = prop(x, z, ry)
    B(g, len, 0.42, 0.95, mat, 0, 0, 0); B(g, len, 0.45, 0.22, mat, 0, 0.42, -0.36)
    B(g, 0.2, 0.25, 0.95, mat, -len / 2 + 0.1, 0.42, 0); B(g, 0.2, 0.25, 0.95, mat, len / 2 - 0.1, 0.42, 0)
    for (let i = 0; i < Math.round(len / 1.1); i++) B(g, 0.4, 0.38, 0.12, MAT.fabric2, -len / 2 + 0.6 + i * 0.95, 0.45, -0.18)
    return g
  }
  const armchair = (x, z, ry, mat = MAT.rust) => { const g = prop(x, z, ry); B(g, 0.85, 0.4, 0.85, mat, 0, 0, 0); B(g, 0.85, 0.42, 0.18, mat, 0, 0.4, -0.33); return g }
  const bed = (x, z, ry, w = 1.8) => {
    const g = prop(x, z, ry)
    B(g, w + 0.12, 0.3, 2.1, MAT.oakDark, 0, 0, 0); B(g, w, 0.24, 2.0, MAT.white, 0, 0.3, 0.02)
    B(g, w + 0.04, 0.08, 1.2, MAT.sage, 0, 0.5, 0.45); B(g, w + 0.5, 1.1, 0.1, MAT.walnut, 0, 0, -1.08)
    B(g, w * 0.42, 0.14, 0.38, MAT.fabric, -w * 0.24, 0.54, -0.72); B(g, w * 0.42, 0.14, 0.38, MAT.fabric, w * 0.24, 0.54, -0.72)
    for (const s of [-1, 1]) { B(g, 0.5, 0.5, 0.42, MAT.oak, s * (w / 2 + 0.5), 0, -0.82); C(g, 0.12, 0.16, 0.36, MAT.lamp, s * (w / 2 + 0.5), 0.5, -0.82) }
    return g
  }
  const wardrobe = (x, z, ry, len) => { const g = prop(x, z, ry); B(g, len, 2.3, 0.6, MAT.fabric, 0, 0, 0); for (let i = 1; i < len / 0.6; i++) B(g, 0.015, 2.2, 0.01, MAT.oakDark, -len / 2 + i * 0.6, 0.05, 0.3); return g }
  const toilet = (x, z, ry) => { const g = prop(x, z, ry); B(g, 0.4, 0.42, 0.55, MAT.white, 0, 0, 0.05); B(g, 0.42, 0.4, 0.18, MAT.white, 0, 0.38, -0.24); return g }
  const vanity = (x, z, ry, len = 1.2) => { const g = prop(x, z, ry); B(g, len, 0.6, 0.5, MAT.oak, 0, 0.2, 0); B(g, len, 0.04, 0.52, MAT.white, 0, 0.8, 0); B(g, len * 0.8, 0.8, 0.03, MAT.metal, 0, 1.15, -0.25); return g }
  const shower = (x, z, w, d) => { const g = prop(x, z); B(g, w, 0.04, d, MAT.stone, 0, 0, 0); B(g, w, 2.0, 0.03, MAT.glass, 0, 0, d / 2); C(g, 0.1, 0.1, 0.02, MAT.metal, 0, 2.0, -d / 2 + 0.2); return g }
  const desk = (x, z, ry, len = 1.4) => {
    const g = prop(x, z, ry)
    B(g, len, 0.04, 0.65, MAT.oak, 0, 0.72, 0); B(g, 0.04, 0.72, 0.6, MAT.walnut, -len / 2 + 0.05, 0, 0); B(g, 0.04, 0.72, 0.6, MAT.walnut, len / 2 - 0.05, 0, 0)
    B(g, 0.55, 0.35, 0.03, MAT.screen, 0, 0.76, -0.2); B(g, 0.48, 0.06, 0.48, MAT.black, 0, 0.45, 0.6); B(g, 0.48, 0.5, 0.06, MAT.black, 0, 0.5, 0.84)
    return g
  }

  // Sala
  B(prop(-4.2, 2.6), 4.4, 0.02, 3.0, MAT.rug, 0, 0.04, 0)
  { const g = prop(-4.2, 0.32); B(g, 3.0, 0.45, 0.45, MAT.walnut, 0, 0, 0); B(g, 1.9, 1.05, 0.05, MAT.screen, 0, 0.95, 0) }
  sofa(-4.2, 4.0, Math.PI, 3.2)
  armchair(-6.9, 2.4, Math.PI / 2, MAT.rust); armchair(-1.5, 2.4, -Math.PI / 2, MAT.olive)
  { const g = prop(-4.2, 2.5); C(g, 0.62, 0.62, 0.05, MAT.oakDark, 0, 0.36, 0, 32); C(g, 0.12, 0.2, 0.36, MAT.oakDark, 0, 0, 0); C(g, 0.12, 0.12, 0.12, MAT.white, 0.25, 0.41, 0.1) }
  { const g = prop(-8.4, 4.4); C(g, 0.02, 0.02, 1.55, MAT.black, 0, 0, 0, 6); C(g, 0.18, 0.26, 0.3, MAT.lamp, 0, 1.5, 0) }
  plant(-8.4, 0.6, 1.2, true); plant(0.9, 4.45, 1.1)
  // Comedor y cocina
  { const g = prop(2.9, 2.7)
    B(g, 1.0, 0.05, 2.1, MAT.oak, 0, 0.72, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(g, 0.06, 0.72, 0.06, MAT.walnut, sx * 0.4, 0, sz * 0.95)
    for (const sx of [-1, 1]) for (const sz of [-0.65, 0, 0.65]) { B(g, 0.44, 0.05, 0.44, MAT.fabric2, sx * 0.78, 0.45, sz); B(g, 0.05, 0.45, 0.44, MAT.fabric2, sx * 1.0, 0.5, sz) }
    for (const sz of [-0.5, 0.5]) { C(g, 0.005, 0.005, 1.0, MAT.black, 0, 1.7, sz, 4); C(g, 0.16, 0.2, 0.18, MAT.lamp, 0, 1.55, sz) } }
  { const g = prop(6.7, 0.42)
    B(g, 4.6, 0.86, 0.65, MAT.white, 0, 0, 0); B(g, 4.6, 0.05, 0.67, MAT.stone, 0, 0.86, 0)
    B(g, 3.6, 0.7, 0.36, MAT.oak, -0.5, 1.5, -0.14); B(g, 0.9, 2.2, 0.68, MAT.metal, 1.85, 0, 0)
    C(g, 0.2, 0.2, 0.02, MAT.black, -1.2, 0.91, 0); C(g, 0.2, 0.2, 0.02, MAT.black, -0.7, 0.91, 0) }
  { const g = prop(6.6, 2.25)
    B(g, 2.6, 0.88, 0.95, MAT.oakDark, 0, 0, 0); B(g, 2.7, 0.06, 1.05, MAT.stone, 0, 0.88, 0)
    for (const sx of [-0.8, 0, 0.8]) { C(g, 0.2, 0.2, 0.05, MAT.black, sx, 0.72, 0.8); C(g, 0.02, 0.02, 0.72, MAT.metal, sx, 0, 0.8, 6) } }
  plant(8.5, 4.5, 1.2, true)
  // Alcoba principal + baño
  bed(-6.3, -3.85, 0, 1.8)
  { const g = prop(-6.3, -2.45); B(g, 1.6, 0.42, 0.45, MAT.olive, 0, 0, 0) }
  wardrobe(-8.6, -1.4, Math.PI / 2, 2.2)
  B(prop(-6.3, -3.0), 3.0, 0.02, 2.4, MAT.rug2, 0, 0.04, 0)
  armchair(-4.3, -0.75, Math.PI + 0.5, MAT.sage); plant(-4.15, -4.5, 1, true)
  { const g = prop(-2.4, -4.45); B(g, 1.9, 0.55, 0.85, MAT.white, 0, 0, 0); B(g, 1.7, 0.02, 0.65, MAT.water, 0, 0.5, 0) }
  vanity(-1.55, -2.6, -Math.PI / 2, 1.5); toilet(-1.6, -1.0, -Math.PI / 2)
  // Alcoba 2
  bed(0.9, -3.85, 0, 1.6)
  desk(-0.75, -1.1, Math.PI / 2, 1.2)
  wardrobe(2.68, -1.75, -Math.PI / 2, 1.6)
  // Baño 2
  shower(4.0, -4.42, 1.7, 1.0); toilet(4.62, -2.9, -Math.PI / 2); vanity(3.33, -2.2, Math.PI / 2, 1.1)
  // Alcoba 3 / Estudio
  if (study) {
    desk(7.0, -4.45, 0, 1.9)
    { const g = prop(5.3, -2.4, Math.PI / 2); B(g, 2.2, 2.2, 0.38, MAT.oak, 0, 0, 0); for (let i = 1; i < 5; i++) B(g, 2.1, 0.03, 0.34, MAT.walnut, 0, i * 0.44, 0.02); for (let i = 0; i < 9; i++) B(g, 0.06 + (i % 3) * 0.02, 0.32, 0.25, [MAT.rust, MAT.olive, MAT.fabric2][i % 3], -0.9 + i * 0.22, 0.44 * (1 + (i % 4)) + 0.02, 0.05) }
    armchair(7.8, -1.4, Math.PI + 0.6, MAT.rust); plant(8.5, -0.5, 1)
  } else {
    bed(7.3, -3.9, 0, 1.4); wardrobe(8.65, -1.4, -Math.PI / 2, 2.0)
  }
  // Balcón
  for (const x of [-6.6, -5.2]) { const g = prop(x, 6.0); B(g, 0.7, 0.3, 1.7, MAT.oakDark, 0, 0, 0); B(g, 0.68, 0.08, 1.2, MAT.fabric, 0, 0.3, 0.2); const b = B(g, 0.68, 0.6, 0.08, MAT.fabric, 0, 0.3, -0.75); b.rotation.x = -0.5 }
  { const g = prop(4.8, 6.0); C(g, 0.4, 0.4, 0.04, MAT.white, 0, 0.7, 0, 24); C(g, 0.04, 0.04, 0.7, MAT.black, 0, 0, 0, 6); for (const s of [-1, 1]) armchair(4.8 + s * 0.9, 6.0, s * -Math.PI / 2, MAT.fabric2) }
  for (const x of [-1.5, 1.5]) { const g = prop(x, 6.7); B(g, 2.2, 0.45, 0.4, MAT.pot, 0, 0, 0); for (let i = 0; i < 4; i++) add(g, new THREE.IcosahedronGeometry(0.32, 0), MAT.leaf2, -0.8 + i * 0.53, 0.65, 0) }
  // Penthouse: terraza con piscina y pérgola
  if (ph) {
    const g = prop(12, 0.5)
    B(g, 4.4, 0.22, 7.6, MAT.stone, 0, 0, -0.5); B(g, 3.8, 0.04, 7.0, MAT.water, 0, 0.2, -0.5)
    for (const z of [4.3, 5.4]) { const l = prop(10.4, z, Math.PI / 2); B(l, 0.7, 0.3, 1.8, MAT.white, 0, 0, 0); const b = B(l, 0.68, 0.55, 0.08, MAT.fabric, 0, 0.3, -0.8); b.rotation.x = -0.5 }
    const p = prop(12, 5.3)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(p, 0.12, 2.6, 0.12, MAT.walnut, sx * 2.6, 0, sz * 1.4)
    for (let i = -2.5; i <= 2.5; i += 0.42) B(p, 0.08, 0.1, 3.0, MAT.oak, i, 2.6, 0)
    plant(14.4, -4.4, 1.3, true); plant(9.6, -4.4, 1.1); plant(14.4, 6.4, 1.1)
  }

  const cx = (X0 + X1) / 2
  root.children.forEach(c => { c.position.x -= cx })

  const room = (id, name, x0, x1, z0, z1) => ({ id, name, area: Math.round((x1 - x0) * (z1 - z0)), c: new THREE.Vector3((x0 + x1) / 2 - cx, 0, (z0 + z1) / 2) })
  const rooms = [
    room('sala', 'Sala', -9, 1.5, 0, 5),
    room('cocina', 'Comedor y cocina', 1.5, 9, 0, 5),
    room('ppal', 'Alcoba principal', -9, -3.6, -5, 0),
    room('banoppal', 'Baño principal', -3.6, -1.2, -5, 0),
    room('alc2', 'Alcoba 2', -1.2, 3, -5, 0),
    room('bano2', 'Baño 2', 3, 5, -5, 0),
    study ? room('estudio', 'Estudio', 5, 9, -5, 0) : room('alc3', 'Alcoba 3', 5, 9, -5, 0),
    room('balcon', 'Balcón', -9, 9, 5, 7),
  ]
  if (ph) rooms.push(room('terraza', 'Terraza y piscina', 9, 15, -5, 7))
  return { root, walls, props, rooms, span: X1 - X0 }
}

const built = {}
const getApt = type => (built[type] ||= buildApartment(type))

// ════════════════════════════════════════════════════════════════════════════
//  INTERFAZ
// ════════════════════════════════════════════════════════════════════════════
let mode = 'tower' // 'tower' | 'busy' | 'apt'
let hovered = null, pinned = false, current = null
const card = $('floorCard'), rail = $('floorRail'), fade = $('fade')

function fillStatus(el, n) { const s = statusOf(n); el.textContent = STATUS_TXT[s]; el.className = 'fc-status ' + s }

for (let n = 1; n <= N_FLOORS; n++) {
  const b = document.createElement('button'); b.textContent = n; b.title = `Piso ${n} · ${STATUS_TXT[statusOf(n)]}`
  if (statusOf(n) === 'sold') b.classList.add('sold')
  b.addEventListener('mouseenter', () => mode === 'tower' && setHover(n))
  b.addEventListener('click', () => { if (isMobile() && hovered !== n) { setHover(n); pinned = true } else openFloor(n) })
  rail.appendChild(b)
  const o = document.createElement('option'); o.value = n; o.textContent = `Piso ${n} · ${aptName(n)}`; $('formFloor').appendChild(o)
}

function setHover(n) {
  if (n === hovered) return
  hovered = n
  rail.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i + 1 === n))
  if (!n) { card.classList.remove('show'); hl.visible = false; return }
  const t = TYPES[typeOf(n)]
  $('fcFloor').textContent = n; fillStatus($('fcStatus'), n)
  $('fcName').textContent = `${aptName(n)} · ${t.label}`
  $('fcArea').textContent = t.area; $('fcBeds').textContent = t.beds; $('fcBaths').textContent = t.baths
  $('fcPrice').textContent = statusOf(n) === 'sold' ? 'Vendido · ver maqueta' : 'Desde ' + money(priceOf(n))
  card.classList.add('show')
  hl.visible = true; hl.position.y = floors[n].y
}

function placeCard() {
  if (!hovered || isMobile() || !card.classList.contains('show')) return
  const y = floors[hovered].y + FH / 2
  const p = new THREE.Vector3(W / 2 + 1.5, y, D / 2 + 1.5).project(tCam)
  const sx = (p.x * 0.5 + 0.5) * view.w, sy = (-p.y * 0.5 + 0.5) * view.h
  const cw = card.offsetWidth, ch = card.offsetHeight
  let left = sx + 22
  if (left + cw > view.w - 70) { const q = new THREE.Vector3(-W / 2 - 1.5, y, D / 2 + 1.5).project(tCam); left = (q.x * 0.5 + 0.5) * view.w - cw - 22 }
  card.style.left = clamp(left, 12, view.w - cw - 12) + 'px'
  card.style.top = clamp(sy - ch / 2, 70, view.h - ch - 12) + 'px'
}

// Raycast
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2()
function pick(e) {
  const r = canvas.getBoundingClientRect()
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
  ray.setFromCamera(ndc, tCam)
  const hit = ray.intersectObjects(hitboxes, false)[0]
  return hit ? hit.object.userData.floor : null
}
let hideT = 0, cardHover = false
card.addEventListener('mouseenter', () => { cardHover = true; clearTimeout(hideT) })
card.addEventListener('mouseleave', () => { cardHover = false; if (!pinned) hideT = setTimeout(() => setHover(null), 250) })

canvas.addEventListener('pointermove', e => {
  const r = canvas.getBoundingClientRect()
  mouse.x = ((e.clientX - r.left) / r.width) * 2 - 1; mouse.y = ((e.clientY - r.top) / r.height) * 2 - 1
  if (mode !== 'tower' || e.pointerType !== 'mouse') return
  const n = pick(e)
  canvas.style.cursor = n ? 'pointer' : ''
  if (n) { clearTimeout(hideT); pinned = false; setHover(n) }
  else if (hovered && !pinned) { clearTimeout(hideT); hideT = setTimeout(() => !cardHover && setHover(null), 250) }
})
let down = null
canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY } })
canvas.addEventListener('pointerup', e => {
  if (mode !== 'tower' || !down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) return
  const n = pick(e)
  if (e.pointerType === 'mouse') { if (n) openFloor(n) }
  else if (n && n === hovered && pinned) openFloor(n)
  else { setHover(n); pinned = !!n }
})
$('fcOpen').addEventListener('click', () => hovered && openFloor(hovered))
if (!canHover) $('hintText').textContent = 'Toca un piso de la torre'

// ─── Abrir piso → maqueta ───────────────────────────────────────────────────
async function openFloor(n) {
  if (mode !== 'tower') return
  if (window.scrollY > 10) { window.scrollTo({ top: 0, behavior: 'smooth' }); await wait(600) }
  mode = 'busy'; current = n; setHover(n); card.classList.remove('show')
  camRig.zoomY = floors[n].y
  await tween({ dur: 850, update: k => { camRig.zoom = k } })
  fade.classList.add('on'); await wait(450)

  const type = typeOf(n), a = getApt(type)
  Object.values(built).forEach(b => { if (b.root.parent) apt.remove(b.root) })
  apt.add(a.root)
  fillPanel(n, a)
  hero.classList.add('apt'); $('aptUi').hidden = false; hl.visible = false
  canvas.style.touchAction = 'none'; canvas.style.cursor = 'grab'

  // muros crecen, muebles aparecen
  a.walls.forEach(w => w.scale.set(1, 0.001, 1)); a.props.forEach(p => p.scale.setScalar(0.001))
  a.walls.forEach((w, i) => tween({ dur: 700, delay: 250 + i * 18, ease: easeOut, update: k => w.scale.y = Math.max(k, 0.001) }))
  a.props.forEach((p, i) => tween({ dur: 520, delay: 800 + i * 22, ease: easeBack, update: k => p.scale.setScalar(Math.max(k, 0.001)) }))

  const d = defaultAptView(a)
  controls.target.set(0, 0, 0.8)
  aCam.position.set(0.01, d.length() * 1.15, 0.8)
  fade.classList.remove('on')
  mode = 'apt'; controls.enabled = false
  const from = aCam.position.clone()
  await tween({ dur: 1700, delay: 150, update: k => { aCam.position.lerpVectors(from, d, k); aCam.lookAt(controls.target) } })
  controls.enabled = true; controls.update()
}

function defaultAptView(a) {
  const s = a.span / 18
  const mob = view.w / view.h < 0.8
  return new THREE.Vector3(13, 18, 19).multiplyScalar(s * (mob ? 2.2 : 1))
}

function fillPanel(n, a) {
  const t = TYPES[typeOf(n)]
  $('apKicker').textContent = `Piso ${n} · ${t.label}`; fillStatus($('apStatus'), n)
  $('apName').textContent = aptName(n)
  $('apArea').textContent = t.area + ' m²'; $('apBeds').textContent = t.beds; $('apBaths').textContent = t.baths
  $('apPrice').textContent = statusOf(n) === 'sold' ? 'Vendido — pregunta por pisos similares' : 'Desde ' + money(priceOf(n))
  $('apDesc').textContent = t.desc
  const msg = `Hola, me interesa el ${aptName(n)} (piso ${n}) de ${PROJECT}. ¿Me pueden dar más información?`
  $('apWhats').href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`
  const ul = $('apRooms'); ul.innerHTML = ''
  const labels = $('roomLabels'); labels.innerHTML = ''
  a.rooms.forEach(r => {
    const li = document.createElement('li'), b = document.createElement('button')
    b.innerHTML = `<span>${r.name}</span><small>${r.area} m²</small>`; b.dataset.room = r.id
    b.addEventListener('click', () => focusRoom(a, r)); li.appendChild(b); ul.appendChild(li)
    const l = document.createElement('button'); l.className = 'room-label'; l.textContent = r.name; l.dataset.room = r.id
    l.addEventListener('click', () => focusRoom(a, r)); labels.appendChild(l); r.el = l
  })
}

function markRoom(id) { document.querySelectorAll('[data-room]').forEach(el => el.classList.toggle('on', el.dataset.room === id)) }

async function focusRoom(a, r) {
  if (mode !== 'apt') return
  markRoom(r.id); controls.enabled = false
  const t0 = controls.target.clone(), p0 = aCam.position.clone()
  const p1 = r.c.clone().add(new THREE.Vector3(5.5, 11, 9.5).multiplyScalar(view.w / view.h < 0.8 ? 1.5 : 1))
  await tween({ dur: 1000, update: k => { controls.target.lerpVectors(t0, r.c, k); aCam.position.lerpVectors(p0, p1, k); aCam.lookAt(controls.target) } })
  controls.enabled = true
}
$('apReset').addEventListener('click', async () => {
  if (mode !== 'apt') return
  markRoom(null); controls.enabled = false
  const t0 = controls.target.clone(), p0 = aCam.position.clone(), t1 = new THREE.Vector3(0, 0, 0.8), p1 = defaultAptView(built[typeOf(current)])
  await tween({ dur: 1000, update: k => { controls.target.lerpVectors(t0, t1, k); aCam.position.lerpVectors(p0, p1, k); aCam.lookAt(controls.target) } })
  controls.enabled = true
})

$('aptBack').addEventListener('click', backToTower)
window.addEventListener('keydown', e => { if (e.key === 'Escape' && mode === 'apt') backToTower() })
async function backToTower() {
  if (mode !== 'apt') return
  mode = 'busy'; controls.enabled = false
  fade.classList.add('on'); await wait(450)
  hero.classList.remove('apt'); $('aptUi').hidden = true; markRoom(null)
  canvas.style.touchAction = 'pan-y'; canvas.style.cursor = ''
  camRig.zoom = 0.35; setHover(null); pinned = false
  mode = 'tower'
  fade.classList.remove('on')
  tween({ dur: 900, update: k => { camRig.zoom = 0.35 * (1 - k) } })
}

function updateLabels() {
  const a = built[typeOf(current)]; if (!a) return
  const v = new THREE.Vector3()
  for (const r of a.rooms) {
    v.copy(r.c).setY(WALL_H + 0.6).project(aCam)
    const x = (v.x * 0.5 + 0.5) * view.w, y = (-v.y * 0.5 + 0.5) * view.h
    r.el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`
    r.el.style.opacity = v.z < 1 && y > 70 && y < view.h - 10 ? 1 : 0
  }
}

// ─── Secciones: tipologías, botones, formulario ─────────────────────────────
const typesEl = $('types')
Object.entries(TYPES).forEach(([k, t]) => {
  const rep = k === 'A' ? 8 : k === 'B' ? 17 : 20
  const el = document.createElement('article'); el.className = 'type'
  el.innerHTML = `<div class="type-img"><img data-thumb="${k}" alt="Maqueta 3D ${t.label}" /></div>
    <div class="type-body"><span class="meta">Pisos ${t.floors[0]}${t.floors[1] !== t.floors[0] ? '–' + t.floors[1] : ''} · ${t.area} m² · ${t.beds} hab · ${t.baths} baños</span>
    <h3>${t.label}</h3><p>${t.desc}</p>
    <div class="row"><span class="price">Desde ${money(t.base)}</span><button class="btn btn-dark btn-sm" data-open-floor="${rep}">Ver en 3D</button></div></div>`
  typesEl.appendChild(el)
})
document.addEventListener('click', e => { const b = e.target.closest('[data-open-floor]'); if (b) openFloor(+b.dataset.openFloor) })

$('visitForm').addEventListener('submit', e => {
  e.preventDefault()
  const f = new FormData(e.target)
  const txt = `Hola, soy ${f.get('nombre')} (${f.get('tel')}). Quiero agendar una visita a ${PROJECT}, me interesa el piso ${f.get('piso')}. ${f.get('msg') || ''}`
  window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(txt.trim())}`, '_blank', 'noopener')
})

const nav = $('nav')
window.addEventListener('scroll', () => nav.classList.toggle('solid', window.scrollY > 40), { passive: true })

// Miniaturas de las maquetas (render único fuera de pantalla)
function renderThumbs() {
  const tr = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  tr.setSize(960, 720); tr.outputColorSpace = THREE.SRGBColorSpace; tr.toneMapping = THREE.ACESFilmicToneMapping
  tr.shadowMap.enabled = true; tr.shadowMap.type = THREE.PCFSoftShadowMap
  const cam = new THREE.PerspectiveCamera(32, 4 / 3, 0.1, 400)
  const prevParents = Object.values(built).filter(b => b.root.parent)
  prevParents.forEach(b => apt.remove(b.root))
  for (const k of Object.keys(TYPES)) {
    const a = getApt(k); apt.add(a.root)
    const s = a.span / 18
    cam.position.set(14 * s, 16 * s, 17 * s); cam.lookAt(0, -0.5, 0.6)
    tr.render(apt, cam)
    const url = tr.domElement.toDataURL('image/jpeg', 0.85)
    document.querySelectorAll(`[data-thumb="${k}"]`).forEach(img => img.src = url)
    if (k === 'PH') $('phImg').src = url
    apt.remove(a.root)
  }
  prevParents.forEach(b => apt.add(b.root))
  tr.dispose(); tr.forceContextLoss()
}

// ─── Bucle y tamaño ─────────────────────────────────────────────────────────
function resize() {
  view.w = canvas.clientWidth; view.h = canvas.clientHeight
  renderer.setSize(view.w, view.h, false)
  fitTower()
  aCam.aspect = view.w / view.h
  if (isMobile()) aCam.setViewOffset(view.w, view.h, 0, view.h * 0.13, view.w, view.h); else aCam.clearViewOffset()
  aCam.updateProjectionMatrix()
}
window.addEventListener('resize', resize)
resize()

let visible = true
new IntersectionObserver(([e]) => { visible = e.isIntersecting }).observe(hero)

function loop(now) {
  requestAnimationFrame(loop)
  runTweens(now)
  if (!visible) return
  if (hero.classList.contains('apt')) {
    if (controls.enabled) controls.update()
    renderer.render(apt, aCam)
    updateLabels()
  } else {
    for (let n = 1; n <= N_FLOORS; n++) {
      const f = floors[n]
      const target = hovered ? (n === hovered ? 2.6 : 0.3) : 0.85
      f.k = lerp(f.k, target * f.intro, 0.12)
      f.glassMat.emissiveIntensity = f.k
    }
    updateTowerCam(now)
    renderer.render(tower, tCam)
    placeCard()
  }
}

// Intro: los pisos se encienden de abajo hacia arriba
for (let n = 1; n <= N_FLOORS; n++) floors[n].intro = 0
requestAnimationFrame(loop)
requestAnimationFrame(() => {
  $('loader').classList.add('done')
  for (let n = 1; n <= N_FLOORS; n++) tween({ dur: 600, delay: 300 + n * 70, ease: easeOut, update: k => floors[n].intro = k })
  setTimeout(() => {
    try { renderThumbs() } catch (err) { console.warn('miniaturas', err) }
    const q = +new URLSearchParams(location.search).get('piso')
    if (q >= 1 && q <= N_FLOORS) setTimeout(() => openFloor(q), 1200)
  }, 600)
})
