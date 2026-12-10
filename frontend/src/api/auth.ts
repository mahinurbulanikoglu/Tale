import { apiRequest } from './client'
import type { AuthResponse, LoginRequest, RegisterRequest } from './types'

// /api/auth uç noktaları.

/** Yanlış e-posta/şifrede API 401 döner (mesajı ApiError içinde). */
export function login(body: LoginRequest) {
  return apiRequest<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

/** Başarılı kayıt da token döndürür; ayrıca login çağırmaya gerek yok. */
export function register(body: RegisterRequest) {
  return apiRequest<AuthResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(body),
  })
}
