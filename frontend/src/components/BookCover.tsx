import { useState } from 'react'
import { spineColorFor } from '../lib/spine'

type BookCoverProps = {
  title: string
  authors: string | null
  coverUrl: string | null
  decorative?: boolean
  className?: string
}

function BookCover({ title, authors, coverUrl, decorative = false, className = '' }: BookCoverProps) {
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
      <div className="flex flex-1 flex-col justify-between overflow-hidden rounded-xs border border-surface/35 px-2 py-2.5 text-surface">
        <span className="line-clamp-4 font-serif text-[15px] leading-tight">{title}</span>
        {authors && <span className="truncate text-[11px] tracking-wide opacity-85">{authors}</span>}
      </div>
    </div>
  )
}

export default BookCover
