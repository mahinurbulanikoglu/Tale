import { useContext } from 'react'
import { AuthContext } from './authContext'

/** Giriş bilgisine erişim: const { user, signIn, signOut } = useAuth() */
export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) {
    throw new Error('useAuth must be used inside <AuthProvider>.')
  }
  return value
}
