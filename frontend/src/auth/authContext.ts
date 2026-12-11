import { createContext } from 'react'
import type { AuthResponse } from '../api/types'

export interface AuthUser {
  userName: string
  email: string
}

export interface AuthContextValue {
  user: AuthUser | null
  signIn: (response: AuthResponse) => void
  signOut: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
