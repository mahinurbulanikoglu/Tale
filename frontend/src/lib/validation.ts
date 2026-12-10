// Formların tarayıcı tarafı kontrolleri. Backend kurallarıyla aynı:
// RegisterRequest (UserName 3–50), Identity ayarları (şifre ≥ 8, rakam, küçük harf), e-posta biçimi.
// Sunucu yine de son sözü söyler; bunlar kullanıcıya hatasını hemen göstermek için.
// Her fonksiyon hata yoksa undefined, varsa mesaj döner.

export function validateEmail(value: string) {
  const email = value.trim()
  if (!email) return 'Please enter your email.'
  // Basit kontrol: bir şey@bir-şey.uzantı
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Please enter a valid email address.'
  return undefined
}

export function validateUserName(value: string) {
  const name = value.trim()
  if (name.length < 3) return 'Username must be at least 3 characters.'
  if (name.length > 50) return 'Username can be at most 50 characters.'
  return undefined
}

/** Login için: yalnızca boş olmamalı. */
export function validatePasswordPresent(value: string) {
  return value ? undefined : 'Please enter your password.'
}

/** Register için: Identity kuralları. */
export function validateNewPassword(value: string) {
  if (value.length < 8) return 'Password must be at least 8 characters.'
  if (!/\d/.test(value)) return 'Password must include at least one number.'
  if (!/[a-z]/.test(value)) return 'Password must include at least one lowercase letter.'
  return undefined
}
