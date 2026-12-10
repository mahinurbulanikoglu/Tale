// Deri cilt renkleri: kapak yer tutucusu ve kategori kutucukları kullanır.
// Tailwind yalnızca kaynak kodda TAM yazılmış sınıf adlarını üretir.
// `bg-spine-${n}` gibi birleştirilmiş adlar çalışmaz; bu yüzden liste halinde yazıyoruz.
export const SPINE_COLORS = ['bg-spine-1', 'bg-spine-2', 'bg-spine-3', 'bg-spine-4', 'bg-spine-5']

/** Sıraya göre renk: yan yana duran öğeler farklı renkte olur. */
export function spineColorAt(index: number) {
  return SPINE_COLORS[index % SPINE_COLORS.length]
}

/** Metne göre sabit renk: aynı kitap her yerde aynı renkte görünür. */
export function spineColorFor(text: string) {
  let sum = 0
  for (const char of text) sum += char.charCodeAt(0)
  return spineColorAt(sum)
}
