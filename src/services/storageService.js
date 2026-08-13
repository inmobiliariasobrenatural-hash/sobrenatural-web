import { storage } from '../firebase.js'
import { ref, uploadString, getDownloadURL } from 'firebase/storage'

export async function uploadPhoto(base64DataUrl, path) {
  if (!base64DataUrl || base64DataUrl.startsWith('http') || base64DataUrl.startsWith('/')) {
    return base64DataUrl
  }
  const storageRef = ref(storage, path)
  await uploadString(storageRef, base64DataUrl, 'data_url')
  return getDownloadURL(storageRef)
}

export async function uploadListingPhotos(photos = [], folderId) {
  return Promise.all(
    photos.map((photo, i) => uploadPhoto(photo, `listings/${folderId}/${i}.jpg`))
  )
}

/**
 * Uploads listing documents (PDFs, Word files) to Firebase Storage.
 * Accepts docs in the shape SellPage produces:
 *   { name: string, size: number, type: string, data: string (base64 DataURL) }
 * Returns lightweight references: { name: string, url: string }
 * Docs that are already a URL (e.g. re-submitted listings) are passed through.
 */
export async function uploadListingDocuments(docs = [], folderId) {
  if (!docs.length) return []
  return Promise.all(
    docs.map(async (doc) => {
      // Already uploaded in a previous submission — keep as-is
      if (!doc.data || doc.url) {
        return { name: doc.name, url: doc.url || '' }
      }
      // Sanitize filename: replace spaces/special chars so Storage path is valid
      const safeName = doc.name.replace(/[^a-zA-Z0-9._-]/g, '_')
      const path = `listings/${folderId}/docs/${safeName}`
      const storageRef = ref(storage, path)
      await uploadString(storageRef, doc.data, 'data_url')
      const url = await getDownloadURL(storageRef)
      return { name: doc.name, url }
    })
  )
}
