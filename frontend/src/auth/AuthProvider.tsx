import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { setUnauthorizedHandler } from '../api/client'
import type { AuthResponse } from '../api/types'
import { AuthContext, type AuthContextValue } from './authContext'
import { clearSession, expiryTime, readSession, saveSession, SESSION_KEY, type Session } from './session'

const USER_QUERY_ROOT = 'lists'

function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [session, setSession] = useState<Session | null>(() => readSession())

  const signIn = useCallback((response: AuthResponse) => {
    setSession(saveSession(response))
  }, [])

  const signOut = useCallback(() => {
    clearSession()
    setSession(null)
    queryClient.removeQueries({ queryKey: [USER_QUERY_ROOT] })
  }, [queryClient])

  useEffect(() => {
    if (!session) return
    const msLeft = expiryTime(session) - Date.now()
    const timer = window.setTimeout(signOut, Math.max(msLeft, 0))
    return () => window.clearTimeout(timer)
  }, [session, signOut])

  useEffect(() => {
    setUnauthorizedHandler(() => {
      signOut()
      const here = window.location.pathname + window.location.search
      if (window.location.pathname !== '/login') {
        navigate(`/login?returnUrl=${encodeURIComponent(here)}`, { replace: true })
      }
    })
    return () => setUnauthorizedHandler(null)
  }, [navigate, signOut])

  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (event.key === SESSION_KEY) setSession(readSession())
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session ? { userName: session.userName, email: session.email } : null,
      signIn,
      signOut,
    }),
    [session, signIn, signOut],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}

export default AuthProvider
