/**
 * Girişten sonra dönülecek adresi güvenli hale getirir.
 * Yalnızca site içi yollar kabul edilir: "/" ile başlamalı, "//" veya "/\" ile başlamamalı
 * (bunlar tarayıcıda başka bir siteye gider). Böylece biri ?returnUrl=https://kotu-site.com
 * içeren bir link hazırlasa bile kullanıcı sitemizden çıkmaz.
 */
export function safeReturnUrl(value: string | null, fallback = '/library'): string {
  if (!value) return fallback
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return fallback
  // Login/Register'a geri dönmek anlamsız.
  if (value.startsWith('/login') || value.startsWith('/register')) return fallback
  return value
}

/** Login ↔ Register geçişinde returnUrl'i korumak için. */
export function withReturnUrl(path: string, returnUrl: string | null): string {
  return returnUrl ? `${path}?returnUrl=${encodeURIComponent(returnUrl)}` : path
}
