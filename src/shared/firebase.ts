import { initializeApp, type FirebaseApp } from 'firebase/app'
import { getAuth, type Auth } from 'firebase/auth'
import { getFirestore, type Firestore } from 'firebase/firestore'

// Firebase settings come from .env.local (see .env.example). These web keys
// are not secret — what protects the shop is firestore.rules — but keeping
// them in .env.local means each copy of the project can point at its own
// Firebase project.
const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

// Until the settings are filled in, the shop keeps working in browser-only
// demo mode (everything saved in this browser's localStorage).
export const firebaseEnabled = Boolean(config.apiKey && config.projectId && config.appId)

let app: FirebaseApp | null = null
let db: Firestore | null = null
let auth: Auth | null = null

if (firebaseEnabled) {
  app = initializeApp(config)
  db = getFirestore(app)
  auth = getAuth(app)
}

export { app, auth, db }
