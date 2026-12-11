const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

// new Date() kullanılmıyor: saat dilimi yüzünden gün bir geri kayabiliyor.
export function formatPublishedDate(value: string): string {
  const match = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/.exec(value.trim())
  if (!match) return value

  const [, year, month, day] = match
  const monthName = month ? MONTHS[Number(month) - 1] : undefined
  if (!monthName) return year
  if (!day) return `${monthName} ${year}`
  return `${monthName} ${Number(day)}, ${year}`
}

export function bookCountLabel(count: number) {
  return count === 1 ? '1 book' : `${count} books`
}
