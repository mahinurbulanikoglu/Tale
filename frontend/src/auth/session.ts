import type { AuthResponse } from '../api/types'

// localStorage'daki token XSS ile okunabilir; üretimde HttpOnly cookie tercih edilir.

export const SESSION_KEY = 'tale.session'

export interface Session {
  token: string
  expiresAt: string
  userName: string
  email: string
}

export function expiryTime(session: Session): number {
  const value = session.expiresAt
  const hasZone = /(Z|[+-]\d{2}:?\d{2})$/.test(value)
  return Date.parse(hasZone ? value : `${value}Z`)
}

function isExpired(session: Session) {
  const time = expiryTime(session)
  return Number.isNaN(time) || time <= Date.now()
}

export function readSession(): Session | null {
  const raw = localStorage.getItem(SESSION_KEY)
  if (!raw) return null

  try {
    const session = JSON.parse(raw) as Session
    if (!session.token || isExpired(session)) {
      clearSession()
      return null
    }
    return session
  } catch {
    clearSession()
    return null
  }
}

export function saveSession(response: AuthResponse): Session {
  const session: Session = {
    token: response.token,
    expiresAt: response.expiresAt,
    userName: response.userName,
    email: response.email,
  }
  localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  return session
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY)
}

export function getToken(): string | null {
  return readSession()?.token ?? null
}
