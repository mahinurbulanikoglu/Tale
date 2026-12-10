import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { setUnauthorizedHandler } from '../api/client'
import type { AuthResponse } from '../api/types'
import { AuthContext, type AuthContextValue } from './authContext'
import { clearSession, expiryTime, readSession, saveSession, SESSION_KEY, type Session } from './session'

// Kullanıcıya özel verilerin önbellek anahtarları bununla başlar (ör. ['lists'], ['lists', 3]).
// Çıkışta bunlar silinir ki bir sonraki kullanıcı öncekinin listelerini görmesin.
const USER_QUERY_ROOT = 'lists'

/** Giriş bilgisini tutar ve tüm uygulamaya dağıtır. main.tsx'te BrowserRouter'ın içinde durur. */
function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  // Başlangıç değeri localStorage'dan: sayfa yenilense de giriş korunur.
  // (Fonksiyon olarak veriyoruz ki yalnızca ilk çizimde okunsun.)
  const [session, setSession] = useState<Session | null>(() => readSession())

  const signIn = useCallback((response: AuthResponse) => {
    setSession(saveSession(response))
  }, [])

  const signOut = useCallback(() => {
    clearSession()
    setSession(null)
    queryClient.removeQueries({ queryKey: [USER_QUERY_ROOT] })
  }, [queryClient])

  // 1) Token'ın süresi dolduğu an otomatik çıkış.
  useEffect(() => {
    if (!session) return
    const msLeft = expiryTime(session) - Date.now()
    const timer = window.setTimeout(signOut, Math.max(msLeft, 0))
    // Temizlik: oturum değişirse ya da bileşen kalkarsa eski zamanlayıcıyı iptal et.
    return () => window.clearTimeout(timer)
  }, [session, signOut])

  // 2) API 401 dönerse (token geçersiz/süresi dolmuş): çıkış yap, Login'e gönder, sonra buraya dönülsün.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      signOut()
      const here = window.location.pathname + window.location.search
      // Login sayfasındaki "yanlış şifre" 401'i yönlendirme gerektirmez.
      if (window.location.pathname !== '/login') {
        navigate(`/login?returnUrl=${encodeURIComponent(here)}`, { replace: true })
      }
    })
    return () => setUnauthorizedHandler(null)
  }, [navigate, signOut])

  // 3) Başka bir sekmede giriş/çıkış yapılırsa bu sekme de güncellensin.
  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (event.key === SESSION_KEY) setSession(readSession())
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  // useMemo: değer yalnızca oturum değişince yeniden oluşturulur; gereksiz yeniden çizimleri önler.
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
