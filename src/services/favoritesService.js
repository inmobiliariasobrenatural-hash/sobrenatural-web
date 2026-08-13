import { db } from '../firebase.js'
import {
  doc, collection, setDoc, deleteDoc,
  getDocs, onSnapshot, serverTimestamp,
} from 'firebase/firestore'

const favCol = (uid) => collection(db, 'users', uid, 'favorites')
const favDoc = (uid, propId) => doc(db, 'users', uid, 'favorites', String(propId))

/** Suscripción en tiempo real — devuelve array de IDs (strings) */
export function subscribeFavorites(uid, onChange) {
  if (!uid) { onChange([]); return () => {} }
  return onSnapshot(favCol(uid), (snap) => {
    onChange(snap.docs.map(d => d.id))
  }, () => onChange([]))
}

/** Suscripción en tiempo real — devuelve array de objetos completos (para ProfilePage) */
export function subscribeFavoriteDocs(uid, onChange) {
  if (!uid) { onChange([]); return () => {} }
  return onSnapshot(favCol(uid), (snap) => {
    onChange(snap.docs.map(d => ({ id: d.id, ...d.data() })))
  }, () => onChange([]))
}

/** Obtener favoritos una sola vez */
export async function fetchFavorites(uid) {
  if (!uid) return []
  try {
    const snap = await getDocs(favCol(uid))
    return snap.docs.map(d => d.id)
  } catch { return [] }
}

/** Añadir un inmueble a favoritos */
export async function addFavorite(uid, property) {
  await setDoc(favDoc(uid, property.id), {
    propId:    String(property.id),
    title:     property.title || property.titulo || '',
    zone:      property.zone  || property.zona   || '',
    price:     property.price || '',
    currency:  property.currency || '',
    image:     property.image || '',
    type:      property.type  || '',
    codigo:    property.codigo_interno || property.codigo || property.id || '',
    savedAt:   serverTimestamp(),
  })
}

/** Quitar un inmueble de favoritos */
export async function removeFavorite(uid, propId) {
  await deleteDoc(favDoc(uid, propId))
}

/** Toggle: añade si no está, quita si ya está. Devuelve el nuevo estado. */
export async function toggleFavorite(uid, property, currentFavIds) {
  const id = String(property.id)
  if (currentFavIds.includes(id)) {
    await removeFavorite(uid, id)
    return false  // fue quitado
  } else {
    await addFavorite(uid, property)
    return true   // fue añadido
  }
}
