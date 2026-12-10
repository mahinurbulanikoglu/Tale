import { createContext } from 'react'
import type { AuthResponse } from '../api/types'

export interface AuthUser {
  userName: string
  email: string
}

export interface AuthContextValue {
  /** Giriş yapan kullanıcı; giriş yoksa null. */
  user: AuthUser | null
  /** Login/Register cevabını kaydeder ve kullanıcıyı giriş yapmış sayar. */
  signIn: (response: AuthResponse) => void
  /** Oturumu kapatır, kullanıcıya özel önbelleği temizler. */
  signOut: () => void
}

// Context: bir değeri prop olarak tek tek aktarmadan tüm alt bileşenlere ulaştırır.
// Değeri AuthProvider verir; bileşenler useAuth() ile okur.
export const AuthContext = createContext<AuthContextValue | null>(null)
