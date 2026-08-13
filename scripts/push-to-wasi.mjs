// ─────────────────────────────────────────────────────────────────────────────
//  PUBLICAR FIREBASE → WASI
//
//  Lee los inmuebles aprobados en Firebase que aún NO están en Wasi
//  (sin campo wasi_id) y los crea en la API de Wasi automáticamente.
//
//  Corre en el prebuild (package.json) junto con sync-wasi.mjs.
//  No rompe el build si algo falla.
//
//  Credenciales en .env:
//    WASI_ID_COMPANY=16026514
//    WASI_TOKEN=2FLM_Vygf_ov35_r3cx   ← token con permiso de escritura (Plan Pro)
//    VITE_FIREBASE_API_KEY=...
//    VITE_FIREBASE_PROJECT_ID=...
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import https from 'node:https'
import http  from 'node:http'

const ROOT       = join(dirname(fileURLToPath(import.meta.url)), '..')
const CACHE_FILE = join(ROOT, 'scripts', '.wasi-sync-cache.json')

// Caché local: { [firebaseDocId]: wasiId }
// Evita crear duplicados si Firebase PATCH falla
function loadCache() {
  try { return JSON.parse(readFileSync(CACHE_FILE, 'utf8')) } catch { return {} }
}
function saveCache(cache) {
  try { writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 2)) } catch {}
}

// ── .env ──────────────────────────────────────────────────────────────────────
function loadEnv() {
  const file = join(ROOT, '.env')
  if (!existsSync(file)) return
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const t = line.trim()
    if (!t || t.startsWith('#')) continue
    const i = t.indexOf('=')
    if (i < 0) continue
    const key = t.slice(0, i).trim()
    const val = t.slice(i + 1).trim().replace(/^["']|["']$/g, '')
    if (process.env[key] === undefined) process.env[key] = val
  }
}
loadEnv()

const WASI_ID   = process.env.WASI_ID_COMPANY
const WASI_TOK  = process.env.WASI_TOKEN
const WASI_USER = process.env.WASI_ID_USER || '168485'  // ID del agente en Wasi
const FB_KEY    = process.env.VITE_FIREBASE_API_KEY
const FB_PROJ   = process.env.VITE_FIREBASE_PROJECT_ID

if (!WASI_ID || !WASI_TOK || !FB_KEY || !FB_PROJ) {
  console.log('[push-to-wasi] Variables faltantes — saltando.')
  process.exit(0)
}

// ── HTTP helpers ──────────────────────────────────────────────────────────────
function postForm(hostname, path, params) {
  const body = new URLSearchParams({ id_company: WASI_ID, wasi_token: WASI_TOK, ...params }).toString()
  return new Promise((resolve, reject) => {
    const req = https.request(
      { hostname, path, method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Content-Length': Buffer.byteLength(body) } },
      (res) => { let d = ''; res.on('data', c => d += c); res.on('end', () => { try { resolve(JSON.parse(d)) } catch { resolve(d) } }) }
    )
    req.on('error', reject)
    req.write(body); req.end()
  })
}

function patchJSON(hostname, path, body) {
  const b = JSON.stringify(body)
  return new Promise((resolve, reject) => {
    const req = https.request(
      { hostname, path, method: 'PATCH', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(b) } },
      (res) => { let d = ''; res.on('data', c => d += c); res.on('end', () => { try { resolve(JSON.parse(d)) } catch { resolve(d) } }) }
    )
    req.on('error', reject)
    req.write(b); req.end()
  })
}

function getJSON(url) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https') ? https : http
    client.get(url, (res) => {
      let d = ''; res.on('data', c => d += c)
      res.on('end', () => { try { resolve(JSON.parse(d)) } catch { reject(new Error('JSON inválido')) } })
    }).on('error', reject)
  })
}

function fetchBuffer(url) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https') ? https : http
    client.get(url, (res) => {
      const chunks = []
      res.on('data', c => chunks.push(c))
      res.on('end', () => resolve({ buffer: Buffer.concat(chunks), contentType: res.headers['content-type'] || 'image/jpeg' }))
    }).on('error', reject)
  })
}

// ── Wasi: mapeo de tipos ──────────────────────────────────────────────────────
const TIPO_MAP = {
  'Casa': 1, 'Apartamento': 2, 'Apartaestudio': 2,
  'Local comercial': 3, 'Local': 3, 'Oficina': 4,
  'Bodega': 5, 'Lote': 6, 'Terreno': 6, 'Lote / Terreno': 6,
  'Finca': 7, 'Casa campestre': 9, 'Casa Campestre': 9, 'Edificio': 8,
}

// ── Wasi: crear propiedad ─────────────────────────────────────────────────────
async function wasiAdd(listing) {
  const isVenta = String(listing.negocio || listing.operation || '').includes('venta')
  const tipo    = TIPO_MAP[listing.tipo || listing.type] || 2
  const precio  = Number(listing.priceValue || listing.precio || 0)

  const data = await postForm('api.wasi.co', '/v1/property/add', {
    id_user:           WASI_USER,
    title:             listing.titulo || listing.title || 'Inmueble en Santa Marta',
    observations:      listing.descripcion || listing.descripcionPlana || '',
    id_property_type:  tipo,
    id_country:        1,
    id_region:         21,   // Magdalena
    id_city:           784,  // Santa Marta
    id_currency:       1,    // COP
    for_sale:          isVenta ? 'true' : 'false',
    for_rent:          isVenta ? 'false' : 'true',
    sale_price:        isVenta ? precio : 0,
    rent_price:        isVenta ? 0 : precio,
    bedrooms:          listing.habitaciones || 0,
    bathrooms:         listing.banos || 0,
    garages:           listing.garajes || listing.garaje || 0,
    area:              listing.area || 0,
    address:           listing.zona || listing.zone || 'Santa Marta, Magdalena',
    latitude:          listing.lat || '',
    longitude:         listing.lng || '',
    stratum:           listing.estrato || '',
    id_property_condition: 2, // Usado
    id_status_on_page:     1, // Activo
    id_availability:       1, // Disponible
    id_publish_on_map:     3, // Publicar punto exacto (1=No publicar, 2=Aproximado, 3=Exacto)
  })

  if (data?.status !== 'success') throw new Error(JSON.stringify(data))
  return data.id_property
}

// ── Wasi: subir foto ──────────────────────────────────────────────────────────
async function wasiUploadPhoto(wasiId, photoUrl, position) {
  const { buffer, contentType } = await fetchBuffer(photoUrl)
  const ext      = contentType.includes('png') ? 'png' : 'jpg'
  const filename = `foto_${position}.${ext}`
  const boundary = `----WasiBoundary${Date.now()}`

  // Construir multipart manualmente
  const head = Buffer.from(
    `--${boundary}\r\nContent-Disposition: form-data; name="id_company"\r\n\r\n${WASI_ID}\r\n` +
    `--${boundary}\r\nContent-Disposition: form-data; name="wasi_token"\r\n\r\n${WASI_TOK}\r\n` +
    `--${boundary}\r\nContent-Disposition: form-data; name="position"\r\n\r\n${position}\r\n` +
    `--${boundary}\r\nContent-Disposition: form-data; name="image"; filename="${filename}"\r\nContent-Type: ${contentType}\r\n\r\n`,
    'utf8'
  )
  const tail = Buffer.from(`\r\n--${boundary}--\r\n`, 'utf8')
  const body = Buffer.concat([head, buffer, tail])

  return new Promise((resolve) => {
    const req = https.request(
      {
        hostname: 'api.wasi.co',
        path:     `/v1/property/upload-image/${wasiId}`,
        method:   'POST',
        headers:  { 'Content-Type': `multipart/form-data; boundary=${boundary}`, 'Content-Length': body.length },
      },
      (res) => { res.resume(); res.on('end', resolve) }
    )
    req.on('error', resolve)
    req.write(body); req.end()
  })
}

// ── Firebase REST ─────────────────────────────────────────────────────────────
async function fbGetListings() {
  const url = `https://firestore.googleapis.com/v1/projects/${FB_PROJ}/databases/(default)/documents/listings?key=${FB_KEY}&pageSize=300`
  const data = await getJSON(url)
  return (data.documents || []).map(doc => {
    if (!doc?.fields) return null
    const out = { _docId: doc.name.split('/').pop() }
    for (const [k, v] of Object.entries(doc.fields)) {
      out[k] = v.stringValue ?? v.integerValue ?? v.doubleValue ?? v.booleanValue ?? ''
    }
    return out
  }).filter(Boolean)
}

async function fbSetWasiId(docId, wasiId) {
  const mask = 'updateMask.fieldPaths=wasi_id'
  const path = `/v1/projects/${FB_PROJ}/databases/(default)/documents/listings/${docId}?${mask}&key=${FB_KEY}`
  await patchJSON('firestore.googleapis.com', path, {
    fields: { wasi_id: { stringValue: String(wasiId) } }
  })
}

// ── Main ──────────────────────────────────────────────────────────────────────
async function main() {
  console.log('[push-to-wasi] Revisando Firebase...')

  let listings
  try {
    listings = await fbGetListings()
  } catch (e) {
    console.log('[push-to-wasi] Firebase no disponible:', e.message, '— saltando.')
    process.exit(0)
  }

  const cache = loadCache()

  // Solo los aprobados, sin wasi_id, sin caché local, y que vienen del formulario del sitio
  const pending = listings.filter(l =>
    l.estado === 'aprobado' &&
    !l.wasi_id &&
    !cache[l._docId] &&
    l.userId   // los listings del sitio siempre tienen userId
  )

  if (!pending.length) {
    console.log('[push-to-wasi] Nada nuevo para sincronizar.')
    process.exit(0)
  }

  console.log(`[push-to-wasi] ${pending.length} inmueble(s) para crear en Wasi.`)
  let ok = 0, fail = 0

  for (const listing of pending) {
    const titulo = listing.titulo || listing.title || '(sin título)'
    try {
      const wasiId = await wasiAdd(listing)

      // Fotos
      let photos = []
      try { photos = listing.photos ? JSON.parse(listing.photos) : [] } catch { photos = [] }
      if (!Array.isArray(photos)) photos = []
      if (!photos.length && listing.image) photos = [listing.image]

      for (let i = 0; i < Math.min(photos.length, 8); i++) {
        try { await wasiUploadPhoto(wasiId, photos[i], i + 1); process.stdout.write('.') }
        catch { /* foto no crítica */ }
      }
      if (photos.length) process.stdout.write('\n')

      // Guardar en caché local (por si Firebase PATCH falla)
      cache[listing._docId] = wasiId
      saveCache(cache)

      // Intentar también en Firebase (puede fallar si las reglas no lo permiten)
      try { await fbSetWasiId(listing._docId, wasiId) } catch { /* no crítico */ }

      console.log(`  ✓ "${titulo}" → Wasi #${wasiId}`)
      ok++
    } catch (e) {
      console.warn(`  ✗ "${titulo}": ${e.message}`)
      fail++
    }
  }

  console.log(`[push-to-wasi] ${ok} creados, ${fail} errores.`)
  process.exit(0)
}

main().catch((e) => {
  console.error('[push-to-wasi] Error fatal:', e.message)
  process.exit(0) // no romper el build
})
