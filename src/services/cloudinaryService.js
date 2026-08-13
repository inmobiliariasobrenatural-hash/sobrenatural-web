// ─────────────────────────────────────────────────────────────────────────────
// Cloudinary — almacenamiento de imágenes y documentos (subida sin firma).
//
// Reemplaza a Firebase Storage para alojar las fotos y documentos de los
// inmuebles. Usa "unsigned upload": no expone ninguna clave secreta, así que es
// seguro ejecutarlo desde el navegador. Solo necesita dos valores públicos
// (el cloud name y el nombre del upload preset), definidos en .env:
//
//   VITE_CLOUDINARY_CLOUD_NAME      → nombre de tu cuenta (ej. "dxxxx")
//   VITE_CLOUDINARY_UPLOAD_PRESET   → preset "unsigned" creado en Cloudinary
//
// Mantiene la MISMA firma que el antiguo storageService para no tocar el resto
// de la app: uploadListingPhotos(photos, folderId) y uploadListingDocuments(docs).
// ─────────────────────────────────────────────────────────────────────────────

const CLOUD_NAME    = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET

const isConfigured  = () => Boolean(CLOUD_NAME && UPLOAD_PRESET)

// Se omite la subida si ya es una URL pública (https://) o ruta local.
// Solo se suben a Cloudinary los base64 DataURLs (fotos tomadas/escaneadas por el usuario).
const isAlreadyHosted = (src) =>
  !src || typeof src !== 'string' || src.startsWith('/') ||
  src.startsWith('https://') || src.startsWith('http://')

/**
 * Sube un único archivo (base64 DataURL) a Cloudinary y devuelve su URL segura.
 * resourceType: 'image' para fotos, 'auto' para documentos (PDF, Word…).
 */
async function uploadOne(dataUrl, resourceType = 'image') {
  const endpoint = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/${resourceType}/upload`
  const form = new FormData()
  form.append('file', dataUrl)
  form.append('upload_preset', UPLOAD_PRESET)

  const res = await fetch(endpoint, { method: 'POST', body: form })
  if (!res.ok) {
    let detail = ''
    try { detail = (await res.json())?.error?.message || '' } catch { /* ignore */ }
    throw new Error(`Cloudinary ${res.status}: ${detail || 'subida rechazada'}`)
  }
  const data = await res.json()
  return data.secure_url
}

/**
 * Sube las fotos del inmueble. Las que ya son URL se conservan tal cual.
 * Devuelve un array de URLs (mismo orden que la entrada).
 */
export async function uploadListingPhotos(photos = [], _folderId) {
  if (!photos.length) return []
  if (!isConfigured()) {
    throw new Error('Cloudinary no está configurado: faltan VITE_CLOUDINARY_CLOUD_NAME o VITE_CLOUDINARY_UPLOAD_PRESET en .env')
  }
  return Promise.all(
    photos.map((photo) => (isAlreadyHosted(photo) ? photo : uploadOne(photo, 'image')))
  )
}

/**
 * Sube los documentos adjuntos (PDF, Word…).
 * Acepta { name, data (base64 DataURL) } y devuelve { name, url }.
 * Los que ya tienen url se conservan. Degrada a [] si no está configurado,
 * porque los documentos son opcionales para publicar.
 */
export async function uploadListingDocuments(docs = [], _folderId) {
  if (!docs.length) return []
  if (!isConfigured()) return []
  return Promise.all(
    docs.map(async (doc) => {
      if (!doc.data || doc.url) {
        return { name: doc.name, url: doc.url || '' }
      }
      const url = await uploadOne(doc.data, 'auto')
      return { name: doc.name, url }
    })
  )
}
