/**
 * generate-sitemap.mjs
 * Genera public/sitemap.xml con TODAS las URLs indexables del sitio.
 * Uso: node scripts/generate-sitemap.mjs
 */

import { writeFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, resolve } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '..')

// ── Importar datos (file:// requerido en Windows con ESM) ───────────────────
const { wasiListings } = await import(new URL(`file:///${ROOT}/src/data/wasiListings.js`.replace(/\\/g, '/')))
const { properties }   = await import(new URL(`file:///${ROOT}/src/data/properties.js`.replace(/\\/g, '/')))
const { blogArticles } = await import(new URL(`file:///${ROOT}/src/data/blog.js`.replace(/\\/g, '/')))

// ── Slugify (misma lógica que src/utils/slugify.js) ─────────────────────────
function slugify(text) {
  return (text || '')
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
}

function propertyUrl(p) {
  const tipo = p.type || p.tipo || p.propertyType || 'inmueble'
  const zona = p.zone || p.zona || p.ubicacion || 'santa-marta'
  const tslug = slugify(`${tipo} en ${zona}`)
  const code  = p.codigo_interno || p.codigo || p.id || 'ref'
  return `/inmueble/${tslug}/${encodeURIComponent(code)}`
}

const BASE = 'https://sobrenaturalinmobiliaria.com'
const TODAY = new Date().toISOString().split('T')[0]

// ── Páginas estáticas ────────────────────────────────────────────────────────
const staticPages = [
  { loc: '/',            changefreq: 'daily',   priority: '1.0' },
  { loc: '/comprar',     changefreq: 'daily',   priority: '0.9' },
  { loc: '/arrendar',    changefreq: 'daily',   priority: '0.9' },
  { loc: '/para-vender', changefreq: 'weekly',  priority: '0.8' },
  { loc: '/avaluo',      changefreq: 'weekly',  priority: '0.7' },
  { loc: '/blog',        changefreq: 'weekly',  priority: '0.8' },
  { loc: '/proyectos',   changefreq: 'weekly',  priority: '0.7' },
]

// ── Inmuebles individuales ───────────────────────────────────────────────────
const allListings = [
  ...wasiListings.filter(p => p.estado !== 'rechazado' && p.estado !== 'inactivo'),
  ...properties,
]

// Deduplicar por código
const seenCodes = new Set()
const uniqueListings = allListings.filter(p => {
  const code = String(p.codigo_interno || p.codigo || p.id || '')
  if (!code || seenCodes.has(code)) return false
  seenCodes.add(code)
  return true
})

const listingUrls = uniqueListings.map(p => ({
  loc:        propertyUrl(p),
  lastmod:    p.updatedAt?.split('T')[0] || p.createdAt?.split('T')[0] || TODAY,
  changefreq: 'weekly',
  priority:   p.destacado_vip ? '0.85' : p.destacado ? '0.80' : '0.70',
}))

// ── Artículos de blog ────────────────────────────────────────────────────────
const blogUrls = blogArticles.map(a => ({
  loc:        `/blog/${a.slug}`,
  lastmod:    a.fecha || TODAY,
  changefreq: 'monthly',
  priority:   '0.65',
}))

// ── Construir XML ────────────────────────────────────────────────────────────
const allUrls = [
  ...staticPages.map(p => ({ ...p, lastmod: TODAY })),
  ...listingUrls,
  ...blogUrls,
]

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
        xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9
        http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">
${allUrls.map(u => `  <url>
    <loc>${BASE}${u.loc}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`).join('\n')}
</urlset>
`

const outPath = resolve(ROOT, 'public', 'sitemap.xml')
writeFileSync(outPath, xml, 'utf-8')

console.log(`✅ Sitemap generado: ${outPath}`)
console.log(`   Páginas estáticas : ${staticPages.length}`)
console.log(`   Inmuebles         : ${listingUrls.length}`)
console.log(`   Artículos de blog : ${blogUrls.length}`)
console.log(`   TOTAL URLs        : ${allUrls.length}`)
