import { db } from '../firebase.js'
import {
  collection, addDoc, getDocs, updateDoc, doc,
  query, where, orderBy, serverTimestamp, onSnapshot,
} from 'firebase/firestore'

const COL = 'leads'

export async function saveLeadFirestore(lead) {
  try {
    const safePhone = String(lead.phone || '').replace(/[^\d+\s()-]/g, '').slice(0, 25)
    const safeEmail = String(lead.email || '').trim().slice(0, 120)
    const docRef = await addDoc(collection(db, COL), {
      ...lead,
      phone:     safePhone,
      email:     safeEmail,
      status:    'nuevo',
      createdAt: serverTimestamp(),
    })
    return { ...lead, id: docRef.id }
  } catch { return null }
}

export async function getLeadsFirestore() {
  try {
    const q = query(collection(db, COL), orderBy('createdAt', 'desc'))
    const snap = await getDocs(q)
    return snap.docs.map(d => ({
      ...d.data(),
      id:        d.id,
      createdAt: d.data().createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
    }))
  } catch { return [] }
}

export async function updateLeadStatusFirestore(id, status) {
  try { await updateDoc(doc(db, COL, id), { status }) } catch {}
}

export async function getLeadCountByPropertyFirestore(propertyId) {
  try {
    const snap = await getDocs(
      query(collection(db, COL), where('propertyId', '==', String(propertyId)))
    )
    return snap.size
  } catch { return 0 }
}

/** Suscripción en tiempo real — devuelve función de limpieza */
export function subscribeLeadsFirestore(onChange) {
  const q = query(collection(db, COL), orderBy('createdAt', 'desc'))
  return onSnapshot(q, (snap) => {
    const leads = snap.docs.map(d => ({
      ...d.data(),
      id:        d.id,
      createdAt: d.data().createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
    }))
    onChange(leads)
  }, () => {})
}
