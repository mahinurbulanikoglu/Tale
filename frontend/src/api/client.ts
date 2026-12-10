import { translateError } from './errorMessages'
import type { ApiErrorBody } from './types'

// Tüm API çağrıları bu dosyadaki apiRequest fonksiyonundan geçer.
// Adres, token ve hata işleme tek yerde olsun diye.

const BASE_URL = import.meta.env.VITE_API_BASE_URL

/** JWT'nin localStorage'daki anahtarı. (Üretimde daha güvenli yöntemler var; öğrenme projesi için yeterli.) */
export const TOKEN_KEY = 'tale.token'

/** API'den başarısız cevap geldiğinde fırlatılan hata. status 0 = sunucuya hiç ulaşılamadı. */
export class ApiError extends Error {
  readonly status: number
  readonly errors: string[]

  constructor(status: number, errors: string[]) {
    super(errors[0] ?? fallbackMessage(status))
    this.name = 'ApiError'
    this.status = status
    this.errors = errors.length > 0 ? errors : [fallbackMessage(status)]
  }
}

// Sunucu mesaj göndermediyse kullanıcıya gösterilecek anlaşılır metin.
export function fallbackMessage(status: number): string {
  switch (status) {
    case 0:
      return 'Could not reach the server. Please check your connection and try again.'
    case 401:
      return 'Please log in to continue.'
    case 404:
      return 'We could not find what you were looking for.'
    case 503:
      return 'Our book source is resting right now. Please try again in a moment.'
    default:
      return 'Something went wrong. Please try again.'
  }
}

// 401 geldiğinde ne yapılacağını (Login'e yönlendirme) auth katmanı sonradan buraya bağlar.
let unauthorizedHandler: (() => void) | null = null

export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler
}

/**
 * API'ye istek atar, JSON cevabı T tipinde döner.
 * Başarısız cevapta ApiError fırlatır.
 * Örnek: apiRequest<string[]>('/api/library/categories')
 */
export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers)
  headers.set('Accept', 'application/json')
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const token = localStorage.getItem(TOKEN_KEY)
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  let response: Response
  try {
    response = await fetch(`${BASE_URL}${path}`, { ...options, headers })
  } catch {
    // Ağ hatası, sunucu kapalı veya HTTPS sertifikasına güvenilmiyor.
    throw new ApiError(0, [])
  }

  if (response.status === 401) {
    localStorage.removeItem(TOKEN_KEY)
    unauthorizedHandler?.()
  }

  if (!response.ok) {
    throw new ApiError(response.status, await readErrors(response))
  }

  // 204 No Content: gövde yok (ör. silme işlemleri).
  if (response.status === 204) {
    return undefined as T
  }

  return (await response.json()) as T
}

// Hata gövdesini { errors: string[] } olarak okumaya çalışır. Gövde boşsa veya biçim farklıysa [] döner.
async function readErrors(response: Response): Promise<string[]> {
  const text = await response.text()
  if (!text) return []

  try {
    const body = JSON.parse(text) as Partial<ApiErrorBody>
    if (Array.isArray(body.errors)) return body.errors.map(translateError)
  } catch {
    // JSON değil; varsayılan mesaj kullanılacak.
  }
  return []
}
