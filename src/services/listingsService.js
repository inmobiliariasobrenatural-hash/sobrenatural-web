import { db } from '../firebase.js'
import {
  collection, doc, addDoc, updateDoc, deleteDoc,
  onSnapshot, getDocs, query, orderBy, serverTimestamp,
  runTransaction,
} from 'firebase/firestore'

const COL = 'listings'

/** Real-time subscription — use only for admin sessions */
export function subscribeListings(onData) {
  const q = query(collection(db, COL), orderBy('createdAt', 'desc'))
  return onSnapshot(q, (snap) => {
    onData(snap.docs.map(d => normalizeDoc(d)))
  }, () => onData([]))
}

/** One-time fetch — use for regular visitors (no persistent WebSocket) */
export async function fetchListings() {
  try {
    const q    = query(collection(db, COL), orderBy('createdAt', 'desc'))
    const snap = await getDocs(q)
    return snap.docs.map(d => normalizeDoc(d))
  } catch {
    return []
  }
}

const CODE_BASE = 1000099 // primer código real = BASE + 1 = 1000100

export async function getNextListingCode() {
  const counterRef = doc(db, 'settings', 'counters')
  const code = await runTransaction(db, async (tx) => {
    const snap    = await tx.get(counterRef)
    const current = snap.exists() ? (snap.data().listingCount || 0) : 0
    // Si el contador aún está en el rango legado (< CODE_BASE) lo elevamos al nuevo base
    const safeBase = Math.max(current, CODE_BASE)
    const next     = safeBase + 1
    tx.set(counterRef, { listingCount: next }, { merge: true })
    return next
  })
  return String(code) // ej. "1000100", "1000101", …
}

export async function addListingFirestore(listing) {
  const docRef = await addDoc(collection(db, COL), {
    ...listing,
    createdAt: serverTimestamp(),
  })
  return docRef.id
}

export async function updateListingFirestore(id, changes) {
  await updateDoc(doc(db, COL, id), { ...changes, updatedAt: serverTimestamp() })
}

export async function deleteListingFirestore(id) {
  await deleteDoc(doc(db, COL, id))
}

function normalizeDoc(d) {
  const data = d.data()
  return {
    ...data,
    id: d.id,
    createdAt: data.createdAt?.toDate?.()?.toISOString() || data.createdAt || new Date().toISOString(),
    title: data.title || data.titulo || '',
    zone:  data.zone  || data.zona  || '',
  }
}
