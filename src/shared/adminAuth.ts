import { useSyncExternalStore } from 'react'
import {
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth'
import { auth } from './firebase'

// Who is signed in to the admin through Firebase Authentication.
export type AdminSession =
  | { status: 'loading' }
  | { status: 'signed-out' }
  | { status: 'signed-in'; email: string }

let session: AdminSession = auth ? { status: 'loading' } : { status: 'signed-out' }
const listeners = new Set<() => void>()

if (auth) {
  onAuthStateChanged(auth, (user) => {
    session = user
      ? { status: 'signed-in', email: user.email ?? '' }
      : { status: 'signed-out' }
    listeners.forEach((listener) => listener())
  })
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useAdminSession() {
  return useSyncExternalStore(subscribe, () => session)
}

const signInMessage = (error: unknown) => {
  const code = (error as { code?: string })?.code ?? ''
  if (
    code.includes('invalid-credential') ||
    code.includes('wrong-password') ||
    code.includes('user-not-found') ||
    code.includes('invalid-email')
  ) {
    return 'That email or password is not right.'
  }
  if (code.includes('too-many-requests')) {
    return 'Too many tries. Wait a few minutes, or reset the password.'
  }
  if (code.includes('network')) return 'Could not reach Firebase. Check the internet connection.'
  if (code.includes('operation-not-allowed')) {
    return 'Email/password sign-in is not switched on in the Firebase console yet.'
  }
  return 'Sign-in failed. Please try again.'
}

export async function adminSignIn(email: string, password: string) {
  if (!auth) throw new Error('Firebase is not set up.')
  try {
    await signInWithEmailAndPassword(auth, email.trim(), password)
  } catch (error) {
    throw new Error(signInMessage(error), { cause: error })
  }
}

export async function adminResetPassword(email: string) {
  if (!auth) throw new Error('Firebase is not set up.')
  try {
    await sendPasswordResetEmail(auth, email.trim())
  } catch (error) {
    throw new Error(signInMessage(error), { cause: error })
  }
}

export function adminSignOut() {
  if (auth) void signOut(auth)
}
