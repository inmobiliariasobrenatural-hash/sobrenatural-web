/**
 * slugify — convierte texto a slug URL amigable sin acentos ni caracteres especiales.
 */
export function slugify(text) {
  return (text || '')
    .toString()
    .toLowerCase()
    .normalize('NFD')                          // separar letras de sus tildes
    .replace(/[̀-ͯ]/g, '')           // eliminar tildes
    .replace(/[^a-z0-9\s-]/g, '')             // eliminar caracteres no permitidos
    .trim()
    .replace(/\s+/g, '-')                      // espacios → guiones
    .replace(/-+/g, '-')                       // colapsar guiones dobles
}

/**
 * Genera la URL canónica de un inmueble para SEO.
 * Formato: /inmueble/[tipo-en-zona]/[codigo]
 * Ejemplo: /inmueble/apartamento-en-bello-horizonte/1000100
 */
export function propertyUrl(property) {
  const tipo  = property.type || property.tipo || property.propertyType || 'inmueble'
  const zona  = property.zone || property.zona || property.ubicacion || 'santa-marta'
  const tslug = slugify(`${tipo} en ${zona}`)
  const code  = property.codigo_interno || property.codigo || property.id || 'ref'
  return `/inmueble/${tslug}/${encodeURIComponent(code)}`
}

/**
 * Extrae el código de propiedad de una URL canónica.
 * /inmueble/apartamento-en-rodadero/1000100 → "1000100"
 * #/inmueble/1000100                        → "1000100"  (compat legado)
 */
export function codeFromUrl() {
  const pathMatch = window.location.pathname.match(/^\/inmueble\/(?:[^/]+\/)?([^/]+)\/?$/)
  if (pathMatch) return decodeURIComponent(pathMatch[1])
  const hashMatch = window.location.hash.match(/^#\/inmueble\/(.+)$/)
  if (hashMatch) return decodeURIComponent(hashMatch[1])
  return null
}

/**
 * Genera la URL canónica de un artículo de blog.
 * /blog/[slug]
 */
export function blogUrl(article) {
  return `/blog/${article.slug}`
}

/**
 * Extrae el slug de blog de la URL actual.
 * /blog/invertir-en-santa-marta-2026 → "invertir-en-santa-marta-2026"
 */
export function blogSlugFromUrl() {
  const m = window.location.pathname.match(/^\/blog\/(.+)\/?$/)
  return m ? m[1] : null
}
