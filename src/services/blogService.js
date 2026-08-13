import { db } from '../firebase.js'
import {
  collection, addDoc, updateDoc, deleteDoc, doc,
  query, orderBy, getDocs, serverTimestamp,
} from 'firebase/firestore'

const COL = 'blogPosts'

export async function getBlogPostsFirestore() {
  try {
    const q = query(collection(db, COL), orderBy('createdAt', 'desc'))
    const snap = await getDocs(q)
    return snap.docs.map(d => ({
      ...d.data(),
      id:    d.id,
      fecha: d.data().createdAt?.toDate?.()?.toISOString() || d.data().fecha || new Date().toISOString(),
    }))
  } catch { return [] }
}

export async function saveBlogPostFirestore(post) {
  // Firestore auto-generated IDs are long strings; short numeric IDs are static articles
  const isFirestoreId = post.id && typeof post.id === 'string' && post.id.length > 10
  if (isFirestoreId) {
    const { id, ...rest } = post
    await updateDoc(doc(db, COL, id), { ...rest, updatedAt: serverTimestamp() })
    return post
  }
  // Quitar `id` (undefined en artículos nuevos): Firestore rechaza valores undefined.
  const { id, ...rest } = post
  const docRef = await addDoc(collection(db, COL), {
    ...rest,
    createdAt: serverTimestamp(),
  })
  return { ...rest, id: docRef.id }
}

export async function deleteBlogPostFirestore(id) {
  await deleteDoc(doc(db, COL, id))
}
