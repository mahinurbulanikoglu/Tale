import { clearSession, getToken } from '../auth/session'
import { translateError } from './errorMessages'
import type { ApiErrorBody } from './types'

const BASE_URL = import.meta.env.VITE_API_BASE_URL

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

export function describeError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 503 || error.status === 0) return fallbackMessage(error.status)
    return error.errors.join(' ')
  }
  return fallbackMessage(500)
}

let unauthorizedHandler: (() => void) | null = null

export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers)
  headers.set('Accept', 'application/json')
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const token = getToken()
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  let response: Response
  try {
    response = await fetch(`${BASE_URL}${path}`, { ...options, headers })
  } catch {
    throw new ApiError(0, [])
  }

  if (response.status === 401) {
    clearSession()
    unauthorizedHandler?.()
  }

  if (!response.ok) {
    throw new ApiError(response.status, await readErrors(response))
  }

  if (response.status === 204) {
    return undefined as T
  }

  return (await response.json()) as T
}

async function readErrors(response: Response): Promise<string[]> {
  const text = await response.text()
  if (!text) return []

  try {
    const body = JSON.parse(text) as Partial<ApiErrorBody>
    if (Array.isArray(body.errors)) return body.errors.map(translateError)
  } catch {
  }
  return []
}
