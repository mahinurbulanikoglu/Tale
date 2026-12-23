import { Link } from 'react-router'
import type { ShelfPlacement } from '../../api/types'
import CloseIcon from './CloseIcon'
import SpineCover from './SpineCover'

type ShelfBookCardProps = {
  placement: ShelfPlacement
  removing: boolean
  onRemove: () => void
  onClose: () => void
}

function ShelfBookCard({ placement, removing, onRemove, onClose }: ShelfBookCardProps) {
  const { book } = placement

  return (
    <section
      aria-labelledby="shelf-book-title"
      className="absolute bottom-4 left-1/2 z-20 flex w-[min(460px,calc(100%-2rem))] -translate-x-1/2 gap-4 rounded-2xl border border-gold-light/35 bg-night-deep/92 p-4 text-surface shadow-float"
    >
      <SpineCover title={book.title} coverUrl={book.coverUrl} className="h-24 w-16" />
      <div className="min-w-0 flex-1">
        <h2 id="shelf-book-title" className="line-clamp-2 font-serif text-xl font-semibold text-surface">
          {book.title}
        </h2>
        <p className="truncate text-sm text-on-night-soft">{book.authors ?? 'Unknown author'}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link
            to={`/books/${encodeURIComponent(book.externalId)}`}
            className="inline-flex h-10 items-center rounded-full bg-primary-hover px-4 text-sm font-bold text-primary-foreground hover:bg-primary"
          >
            View details
          </Link>
          <button
            type="button"
            onClick={onRemove}
            disabled={removing}
            className="h-10 rounded-full border border-surface/25 px-4 text-sm font-semibold hover:bg-surface/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {removing ? 'Removing…' : 'Remove from shelf'}
          </button>
        </div>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close book details"
        className="grid size-11 flex-none place-items-center rounded-full border border-surface/20 hover:bg-surface/10"
      >
        <CloseIcon />
      </button>
    </section>
  )
}

export default ShelfBookCard
