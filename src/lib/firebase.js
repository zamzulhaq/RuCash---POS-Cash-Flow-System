import { getApp, getApps, initializeApp } from 'firebase/app'
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentSingleTabManager,
} from 'firebase/firestore'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.trim() || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim() || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim() || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim() || '',
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim() || '',
}

function isPlaceholderValue(value) {
  if (!value) return true
  const normalized = value.toLowerCase()
  return (
    normalized.startsWith('your_') ||
    normalized.includes('your_project_id') ||
    normalized.includes('placeholder') ||
    normalized.includes('changeme')
  )
}

export const isFirebaseConfigured = Object.values(firebaseConfig).every(
  (value) => !isPlaceholderValue(value),
)

let app = null
let db = null
let firebaseInitError = null

if (isFirebaseConfigured) {
  try {
    app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig)

    try {
      db = initializeFirestore(app, {
        localCache: persistentLocalCache({
          tabManager: persistentSingleTabManager(),
        }),
      })
    } catch (firestoreError) {
      // Fallback ketika HMR memanggil initializeFirestore lebih dari sekali
      if (firestoreError?.code === 'failed-precondition') {
        db = getFirestore(app)
      } else {
        throw firestoreError
      }
    }
  } catch (error) {
    firebaseInitError = error
    console.warn(
      '[RuCash Firebase] Gagal menginisialisasi Firebase/Firestore:',
      error,
    )
  }
} else {
  console.info(
    '[RuCash Firebase] Konfigurasi Firebase masih placeholder. Mode lokal aktif hingga .env.local diisi.',
  )
}

export { app, db, firebaseInitError }
