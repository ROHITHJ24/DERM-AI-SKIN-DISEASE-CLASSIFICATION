import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import { getStorage } from 'firebase/storage'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'dev-key',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'dev.local',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'dev-project',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'dev-bucket',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '0',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || 'dev-app',
}

const app = initializeApp(firebaseConfig)
export const auth = getAuth(app)
export const db = getFirestore(app)
export const storage = getStorage(app)
