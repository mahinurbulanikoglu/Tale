import { useState } from 'react'

type BookCoverProps = {
  title: string
  authors: string | null
  coverUrl: string | null
  /** true: kapak yanında başlık zaten yazılıysa ekran okuyucu kapağı atlasın. */
  decorative?: boolean
  /** Dışarıdan ek sınıf (ör. hover efekti). */
  className?: string
}

// Tailwind yalnızca kaynak kodda TAM yazılmış sınıf adlarını üretir.
// `bg-spine-${n}` gibi birleştirilmiş adlar çalışmaz; bu yüzden liste halinde yazıyoruz.
const SPINE_COLORS = ['bg-spine-1', 'bg-spine-2', 'bg-spine-3', 'bg-spine-4', 'bg-spine-5']

// Aynı kitap her seferinde aynı renkte görünsün diye başlıktan sabit bir sayı üretir.
function spineColorFor(title: string) {
  let sum = 0
  for (const char of title) sum += char.charCodeAt(0)
  return SPINE_COLORS[sum % SPINE_COLORS.length]
}

/** Kitap kapağı. Resim yoksa ya da yüklenemezse bez cilt görünümlü yer tutucu gösterir. */
function BookCover({ title, authors, coverUrl, decorative = false, className = '' }: BookCoverProps) {
  // state: bileşenin hatırladığı, değişince ekranı yeniden çizdiren değer.
  const [imageFailed, setImageFailed] = useState(false)

  const base = `aspect-2/3 w-full rounded-sm shadow-book ${className}`

  if (coverUrl && !imageFailed) {
    return (
      <img
        src={coverUrl}
        alt={decorative ? '' : `Cover of ${title}`}
        loading="lazy"
        onError={() => setImageFailed(true)}
        className={`${base} bg-border object-cover`}
      />
    )
  }

  return (
    <div
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : `Cover of ${title}`}
      aria-hidden={decorative ? true : undefined}
      className={`${base} flex p-2 ${spineColorFor(title)}`}
    >
      {/* İçteki ince çerçeve: eski cilt kapaklarındaki baskı çizgisi. */}
      <div className="flex flex-1 flex-col justify-between overflow-hidden rounded-xs border border-surface/35 px-2 py-2.5 text-surface">
        <span className="line-clamp-4 font-serif text-[15px] leading-tight">{title}</span>
        {authors && <span className="truncate text-[11px] tracking-wide opacity-85">{authors}</span>}
      </div>
    </div>
  )
}

export default BookCover
