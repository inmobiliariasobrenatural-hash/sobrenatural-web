import { db } from '../firebase.js'
import {
  collection, updateDoc, deleteDoc, doc,
  query, orderBy, onSnapshot,
} from 'firebase/firestore'

export function subscribeUsers(onData) {
  const q = query(collection(db, 'users'), orderBy('createdAt', 'asc'))
  return onSnapshot(q, (snap) => {
    onData(snap.docs.map(d => ({ ...d.data(), id: d.id })))
  }, () => onData([]))
}

export async function updateUserRoleFirestore(uid, rol) {
  await updateDoc(doc(db, 'users', uid), { rol })
}

export async function deleteUserFirestore(uid) {
  // Removes Firestore profile. Firebase Auth account stays but loses role/access.
  await deleteDoc(doc(db, 'users', uid))
}
