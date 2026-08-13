import { auth, db } from '../firebase.js'
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
  GoogleAuthProvider,
  signInWithPopup,
} from 'firebase/auth'
import { doc, setDoc, getDoc, updateDoc } from 'firebase/firestore'

const googleProvider = new GoogleAuthProvider()
googleProvider.setCustomParameters({ prompt: 'select_account' })

const ADMIN_EMAIL = import.meta.env.VITE_ADMIN_EMAIL || 'inmobiliariasobrenatural@gmail.com'

export function listenAuth(callback) {
  return onAuthStateChanged(auth, async (firebaseUser) => {
    if (!firebaseUser) { callback(null); return }

    // ── Step 1: respond immediately with basic auth data ─────────────────────
    // The UI updates right away — no Firestore round-trip needed to show
    // the dashboard. Admin is detectable from email alone (no rol needed).
    const basic = { id: firebaseUser.uid, email: firebaseUser.email }
    callback(basic)

    // ── Step 2: enrich silently with Firestore profile ────────────────────────
    // Name, phone, rol, etc. arrive a moment later and trigger a second render.
    try {
      const snap    = await getDoc(doc(db, 'users', firebaseUser.uid))
      const profile = snap.exists() ? snap.data() : {}
      if (firebaseUser.email === ADMIN_EMAIL && profile.rol !== 'admin') {
        await setDoc(doc(db, 'users', firebaseUser.uid), { rol: 'admin' }, { merge: true })
        profile.rol = 'admin'
      }
      callback({ ...basic, ...profile })
    } catch {
      // Basic profile already sent — nothing more to do.
    }
  })
}

export async function loginWithEmail(email, password) {
  try {
    await signInWithEmailAndPassword(auth, email, password)
    return { success: true }
  } catch (err) {
    return { error: translateAuthError(err.code) }
  }
}

export async function registerWithEmail({ name, email, password, phone }) {
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password)
    await setDoc(doc(db, 'users', cred.user.uid), {
      name, email, phone,
      rol: 'usuario',
      createdAt: new Date().toISOString(),
    })
    return { success: true }
  } catch (err) {
    return { error: translateAuthError(err.code) }
  }
}

export async function loginWithGoogle() {
  try {
    const cred = await signInWithPopup(auth, googleProvider)
    const u    = cred.user
    // Crear perfil en Firestore si es la primera vez
    const ref  = doc(db, 'users', u.uid)
    const snap = await getDoc(ref)
    if (!snap.exists()) {
      await setDoc(ref, {
        name:      u.displayName || '',
        email:     u.email       || '',
        phone:     u.phoneNumber || '',
        photoURL:  u.photoURL    || '',
        rol:       'usuario',
        provider:  'google',
        createdAt: new Date().toISOString(),
      })
    }
    return { success: true }
  } catch (err) {
    if (err.code === 'auth/popup-closed-by-user') return { error: null } // canceló
    return { error: translateAuthError(err.code) }
  }
}

export async function logoutFirebase() {
  await signOut(auth)
}

export async function resetPassword(email) {
  try {
    await sendPasswordResetEmail(auth, email)
    return { success: true }
  } catch (err) {
    return { error: translateAuthError(err.code) }
  }
}

export async function updateUserProfile(uid, changes) {
  try {
    await setDoc(doc(db, 'users', uid), changes, { merge: true })
    return { success: true }
  } catch (err) {
    console.error('updateUserProfile error:', err)
    return { error: 'No se pudo actualizar el perfil. Intenta de nuevo.' }
  }
}

function translateAuthError(code) {
  const map = {
    'auth/invalid-credential':     'Correo o contraseña incorrectos.',
    'auth/user-not-found':         'No existe una cuenta con ese correo.',
    'auth/wrong-password':         'Contraseña incorrecta.',
    'auth/email-already-in-use':   'Ya existe una cuenta con ese correo.',
    'auth/weak-password':          'La contraseña debe tener mínimo 6 caracteres.',
    'auth/invalid-email':          'El correo electrónico no es válido.',
    'auth/too-many-requests':      'Demasiados intentos. Espera unos minutos.',
    'auth/network-request-failed': 'Sin conexión a internet. Verifica tu red.',
    'auth/operation-not-allowed':  'Método de autenticación no habilitado en Firebase.',
  }
  return map[code] || 'Error de autenticación. Intenta de nuevo.'
}
