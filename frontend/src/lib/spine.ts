// Tailwind yalnızca kaynak kodda TAM yazılmış sınıf adlarını üretir.
export const SPINE_COLORS = ['bg-spine-1', 'bg-spine-2', 'bg-spine-3', 'bg-spine-4', 'bg-spine-5']

export function spineColorAt(index: number) {
  return SPINE_COLORS[index % SPINE_COLORS.length]
}

export function spineIndexFor(text: string) {
  let sum = 0
  for (const char of text) sum += char.charCodeAt(0)
  return sum % SPINE_COLORS.length
}

export function spineColorFor(text: string) {
  return spineColorAt(spineIndexFor(text))
}
