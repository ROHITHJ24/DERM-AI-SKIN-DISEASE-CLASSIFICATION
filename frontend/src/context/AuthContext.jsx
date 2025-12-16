import { createContext, useContext, useEffect, useState } from 'react'
import { auth, db } from '../firebase'
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  sendPasswordResetEmail,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  signOut,
  updateProfile,
  updatePassword,
} from 'firebase/auth'
import { doc, getDoc, setDoc } from 'firebase/firestore'

const AuthCtx = createContext({ user: null, role: null, profile: null, loading: true })

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [role, setRole] = useState(null)
  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState(null)
  const [authOpen, setAuthOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u)
      if (u) {
        const ref = doc(db, 'users', u.uid)
        const snap = await getDoc(ref)
        if (!snap.exists()) {
          // Auto-provision minimal profile with defaults
          const seed = {
            email: u.email || '',
            name: u.displayName || '',
            role: 'patient',
            createdAt: new Date().toISOString(),
          }
          await setDoc(ref, seed, { merge: true })
          setProfile(seed)
          setRole(seed.role)
        } else {
          const data = snap.data()
          // Ensure role fallback if missing
          if (!data.role) {
            await setDoc(ref, { role: 'patient' }, { merge: true })
          }
          setRole(data.role || 'patient')
          setProfile(data)
        }
      } else {
        setRole(null)
        setProfile(null)
      }
      setLoading(false)
    })
    return () => unsub()
  }, [])

  const login = async (email, password, remember) => {
    await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence)
    const res = await signInWithEmailAndPassword(auth, email, password)
    return res.user
  }

  const signup = async (email, password, profile = {}) => {
    const res = await createUserWithEmailAndPassword(auth, email, password)
    await setDoc(doc(db, 'users', res.user.uid), { email, role: 'patient', ...profile }, { merge: true })
    return res.user
  }

  const googleSignIn = async () => {
    const provider = new GoogleAuthProvider()
    const res = await signInWithPopup(auth, provider)
    await setDoc(doc(db, 'users', res.user.uid), { email: res.user.email, name: res.user.displayName || '', role: 'patient' }, { merge: true })
    return res.user
  }

  const resetPassword = async (email) => {
    await sendPasswordResetEmail(auth, email)
  }

  const logout = async () => { await signOut(auth) }

  const updateProfileName = async (name) => {
    if (!auth.currentUser) throw new Error('Not authenticated')
    await updateProfile(auth.currentUser, { displayName: name })
    const ref = doc(db, 'users', auth.currentUser.uid)
    await setDoc(ref, { name }, { merge: true })
    setProfile((p) => ({ ...(p || {}), name }))
  }

  const changePassword = async (newPassword) => {
    if (!auth.currentUser) throw new Error('Not authenticated')
    await updatePassword(auth.currentUser, newPassword)
  }

  const openAuth = () => setAuthOpen(true)
  const closeAuth = () => setAuthOpen(false)
  const openProfile = () => setProfileOpen(true)
  const closeProfile = () => setProfileOpen(false)

  const value = {
    user,
    role,
    profile,
    loading,
    login,
    signup,
    googleSignIn,
    resetPassword,
    logout,
    updateProfileName,
    changePassword,
    authOpen,
    openAuth,
    closeAuth,
    profileOpen,
    openProfile,
    closeProfile,
  }
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>
}

export function useAuth() { return useContext(AuthCtx) }
