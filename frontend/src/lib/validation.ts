export function validateEmail(value: string) {
  const email = value.trim()
  if (!email) return 'Please enter your email.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Please enter a valid email address.'
  return undefined
}

export function validateUserName(value: string) {
  const name = value.trim()
  if (name.length < 3) return 'Username must be at least 3 characters.'
  if (name.length > 50) return 'Username can be at most 50 characters.'
  return undefined
}

export function validatePasswordPresent(value: string) {
  return value ? undefined : 'Please enter your password.'
}

export function validateNewPassword(value: string) {
  if (value.length < 8) return 'Password must be at least 8 characters.'
  if (!/\d/.test(value)) return 'Password must include at least one number.'
  if (!/[a-z]/.test(value)) return 'Password must include at least one lowercase letter.'
  return undefined
}
