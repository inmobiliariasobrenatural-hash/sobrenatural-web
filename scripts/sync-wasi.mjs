// ─────────────────────────────────────────────────────────────────────────────
//  SINCRONIZACIÓN WASI → PÁGINA  (un solo sentido: de Wasi a la web)
//
//  Descarga el inventario actual de inmuebles desde la API de Wasi y lo escribe
//  en src/data/wasiListings.js con el formato que usa el sitio.
//
//  Se ejecuta automáticamente ANTES de cada build (script "prebuild" en
//  package.json), así que cada vez que publicas con PUBLICAR.bat el sitio trae
//  lo último de Wasi. No expone el token en el navegador (vive en .env).
//
//  Si Wasi no responde o falla algo, NO rompe el build: conserva el archivo
//  actual y continúa (exit 0).
//
//  Credenciales en .env:
//    WASI_ID_COMPANY=16026514
//    WASI_TOKEN=xxxxxxxxxxxx
// ─────────────────────────────────────────────────────────────────────────────
import { writeFileSync, readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import https from 'node:https'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

// Carga .env manualmente (Node "pelado" no lo hace solo). Sin dependencias.
function loadEnv() {
  const file = join(ROOT, '.env')
  if (!existsSync(file)) return
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const t = line.trim()
    if (!t || t.startsWith('#')) continue
    const i = t.indexOf('=')
    if (i === -1) continue
    const key = t.slice(0, i).trim()
    let val = t.slice(i + 1).trim().replace(/^["']|["']$/g, '')
    if (process.env[key] === undefined) process.env[key] = val
  }
}
loadEnv()

const ID_COMPANY = process.env.WASI_ID_COMPANY || process.env.VITE_WASI_ID_COMPANY
const TOKEN      = process.env.WASI_TOKEN      || process.env.VITE_WASI_TOKEN

const API  = 'https://api.wasi.co/v1'
const auth = () => `id_company=${ID_COMPANY}&wasi_token=${TOKEN}`
const OUT  = join(ROOT, 'src', 'data', 'wasiListings.js')

// GET JSON usando node:https (compatible con cualquier versión de Node)
function getJSON(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = ''
      res.on('data', (c) => { data += c })
      res.on('end', () => {
        try { resolve(JSON.parse(data)) } catch (e) { reject(new Error('Respuesta no-JSON de Wasi')) }
      })
    }).on('error', reject)
  })
}

// Catálogo de tipos: { id_property_type: "Casa" }
async function fetchTypes() {
  try {
    const r = await getJSON(`${API}/property-type/all?${auth()}`)
    const map = {}
    for (const k of Object.keys(r)) {
      const t = r[k]
      if (t && t.id_property_type && t.name && !/^models\//.test(t.name)) {
        map[t.id_property_type] = t.name
      }
    }
    return map
  } catch { return {} }
}

const truthy = (v) => v === true || v === 1 || v === '1' || v === 'true'

function specsFrom(p) {
  const s = []
  const bd = parseInt(p.bedrooms) || 0
  const ga = parseInt(p.garages) || 0
  const ba = parseInt(p.bathrooms) || 0
  const ar = parseFloat(p.area) || 0
  if (bd) s.push({ value: String(bd), label: bd === 1 ? 'alcoba' : 'alcobas' })
  if (ga) s.push({ value: String(ga), label: ga === 1 ? 'garaje' : 'garajes' })
  if (ba) s.push({ value: String(ba), label: ba === 1 ? 'baño' : 'baños' })
  if (ar) s.push({ value: String(Math.round(ar)), label: 'm²' })
  return s
}

// Elimina tags HTML y decodifica entidades comunes para facilitar búsqueda de texto
function stripHtml(html) {
  return String(html || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&ntilde;/g, 'ñ').replace(/&Ntilde;/g, 'Ñ')
    .replace(/&aacute;/g, 'á').replace(/&eacute;/g, 'é').replace(/&iacute;/g, 'í')
    .replace(/&oacute;/g, 'ó').replace(/&uacute;/g, 'ú').replace(/&uuml;/g, 'ü')
    .replace(/&Aacute;/g, 'Á').replace(/&Eacute;/g, 'É').replace(/&Iacute;/g, 'Í')
    .replace(/&Oacute;/g, 'Ó').replace(/&Uacute;/g, 'Ú')
    .replace(/&amp;/g, '&').replace(/&nbsp;/gi, ' ').replace(/&iexcl;/g, '¡')
    .replace(/&iquest;/g, '¿').replace(/&sup2;/g, '²').replace(/&zwj;/g, '')
    .replace(/&[a-z]+;/gi, ' ').replace(/\s+/g, ' ').trim()
}

// Campos booleanos de amenidades que envía la API de Wasi → nuestras claves
const WASI_AMENITY_MAP = {
  elevator:           'ascensor',
  swimming_pool:      'piscina',
  pool:               'piscina',
  air_conditioning:   'aire',
  furnished:          'amoblado',
  jacuzzi:            'jacuzzi',
  balcony:            'balcon',
  electric_plant:     'planta',
  security:           'vigilancia',
  security_cameras:   'vigilancia',
  bbq:                'bbq',
  bbq_zone:           'bbq',
  terrace:            'terraza',
  storage:            'deposito',
  storage_room:       'deposito',
  gym:                'gimnasio',
  sea_view:           'vista_mar',
  ocean_view:         'vista_mar',
  closed_urbanization:'urbanizacion',
  gated_community:    'urbanizacion',
  social_room:        'salon',
  common_areas:       'salon',
}

function amenidadesFrom(p, descripcionPlana) {
  const found = new Set()
  // 1. Campos booleanos de la API
  for (const [wasiKey, ourKey] of Object.entries(WASI_AMENITY_MAP)) {
    if (truthy(p[wasiKey])) found.add(ourKey)
  }
  // 2. Fallback: buscar en descripción limpia
  const desc = descripcionPlana.toLowerCase()
  const textMap = [
    ['piscina',    /piscina/],
    ['ascensor',   /ascensor/],
    ['gimnasio',   /gimnasio/],
    ['amoblado',   /amoblad[oa]/],
    ['jacuzzi',    /jacuzzi/],
    ['balcon',     /balc[oó]n/],
    ['planta',     /planta el[eé]ctrica/],
    ['vigilancia', /vigilancia/],
    ['bbq',        /parrilla|barbacoa|quincho|bbq/],
    ['terraza',    /terraza/],
    ['deposito',   /dep[oó]sito/],
    ['salon',      /sal[oó]n comunal|area social|área social/],
    ['turismo',    /tur[ií]stic[oa]|renta corta/],
    ['vista_mar',  /vista al mar|frente al mar/],
    ['aire',       /aire acondicionado/],
    ['urbanizacion',/urbanizaci[oó]n cerrada|conjunto cerrado/],
  ]
  for (const [key, rx] of textMap) {
    if (rx.test(desc)) found.add(key)
  }
  return [...found]
}

function photosFrom(p) {
  const out = []
  const push = (u) => { if (u && typeof u === 'string' && !out.includes(u)) out.push(u) }
  if (p.main_image) push(p.main_image.url_original || p.main_image.url_big || p.main_image.url)
  if (p.galleries) {
    // galleries puede ser array o un objeto; cada elemento es a su vez
    // un objeto { "0": {url_original, ...}, "1": {url_original, ...} }
    const groups = Array.isArray(p.galleries) ? p.galleries : Object.values(p.galleries)
    for (const group of groups) {
      if (!group || typeof group !== 'object') continue
      for (const img of Object.values(group)) {
        if (img && typeof img === 'object') {
          push(img.url_original || img.url_big || img.url)
        }
      }
    }
  }
  return out
}

function mapProperty(p, types, operation) {
  const isVenta    = operation === 'venta'
  const priceLabel = (isVenta ? p.sale_price_label : p.rent_price_label) || ''
  const priceValue = parseInt(isVenta ? p.sale_price : p.rent_price) || 0
  const photos     = photosFrom(p)
  const descripcionPlana = stripHtml(p.observations || '')
  return {
    id:          `wasi-${p.id_property}-${operation}`,
    codigo:      String(p.id_property),
    operation,
    negocio:     operation,
    type:        types[p.id_property_type] || 'Inmueble',
    title:       p.title || '',
    zone:        [p.zone_label, p.city_label].filter(Boolean).join(', '),
    city:        p.city_label || 'Santa Marta',
    price:       priceValue > 0 ? priceLabel : 'Consultar precio',
    priceValue,
    currency:    p.iso_currency || 'COP',
    tag:         isVenta ? 'En venta' : 'Arriendo',
    tagClass:    isVenta ? '' : 'rent',
    image:       photos[0] || '',
    photos,
    specs:       specsFrom(p),
    estrato:     p.stratum ? String(p.stratum) : '',
    habitaciones: parseInt(p.bedrooms) || 0,
    banos:        parseInt(p.bathrooms) || 0,
    garajes:      parseInt(p.garages) || 0,
    area:         parseFloat(p.area) || 0,
    descripcion:  p.observations || '',
    descripcionPlana,
    amenidades:   amenidadesFrom(p, descripcionPlana),
    lat:         p.latitude  != null ? String(p.latitude)  : '',
    lng:         p.longitude != null ? String(p.longitude) : '',
    estado:      'Activo',
    _source:     'wasi',
  }
}

async function main() {
  if (!ID_COMPANY || !TOKEN) {
    console.warn('[sync-wasi] Faltan WASI_ID_COMPANY / WASI_TOKEN en .env. Se conserva wasiListings.js actual.')
    process.exit(0)
  }

  const types = await fetchTypes()

  const take = 50
  let skip = 0
  let total = Infinity
  const raw = []

  while (skip < total) {
    const r = await getJSON(`${API}/property/search?${auth()}&take=${take}&skip=${skip}&order=desc`)
    total = parseInt(r.total) || 0
    let got = 0
    for (const k of Object.keys(r)) {
      if (k === 'total' || k === 'status') continue
      const p = r[k]
      if (p && p.id_property) { raw.push(p); got++ }
    }
    if (got === 0) break
    skip += take
    if (skip > 10000) break // tope de seguridad
  }

  const listings = []
  for (const p of raw) {
    if (truthy(p.for_sale)) listings.push(mapProperty(p, types, 'venta'))
    if (truthy(p.for_rent)) listings.push(mapProperty(p, types, 'arriendo'))
  }

  if (!listings.length) {
    console.warn('[sync-wasi] La API no devolvió inmuebles válidos. Se conserva el archivo actual.')
    process.exit(0)
  }

  const header =
    `// Auto-generado desde la API de Wasi — NO EDITAR MANUALMENTE\n` +
    `// Generado: ${new Date().toISOString()}\n` +
    `// ${listings.length} listados (de ${raw.length} inmuebles en Wasi)\n\n`
  writeFileSync(OUT, header + `export const wasiListings = ${JSON.stringify(listings, null, 2)}\n`, 'utf8')
  console.log(`[sync-wasi] OK — ${listings.length} listados sincronizados desde Wasi.`)
}

main().catch((e) => {
  console.warn('[sync-wasi] Error de sincronización, se conserva wasiListings.js actual:', e.message)
  process.exit(0) // nunca rompe el build
})
