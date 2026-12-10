const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

/**
 * Google'ın serbest biçimli yayın tarihini okunur hale getirir.
 * "2005" → "2005", "2005-06" → "June 2005", "2005-06-01" → "June 1, 2005".
 * Tanınmayan biçim olduğu gibi döner.
 * (new Date() kullanmıyoruz: saat dilimi yüzünden gün bir geri kayabiliyor.)
 */
export function formatPublishedDate(value: string): string {
  const match = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/.exec(value.trim())
  if (!match) return value

  const [, year, month, day] = match
  const monthName = month ? MONTHS[Number(month) - 1] : undefined
  if (!monthName) return year
  if (!day) return `${monthName} ${year}`
  return `${monthName} ${Number(day)}, ${year}`
}
