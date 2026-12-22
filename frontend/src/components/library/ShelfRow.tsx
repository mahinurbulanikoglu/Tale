import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import type { BookInfo } from '../../api/types'
import BookCard from '../BookCard'
import BookCover from '../BookCover'
import EmptyState from '../EmptyState'
import ErrorMessage from '../ErrorMessage'

type ShelfRowProps = {
  id?: string
  eyebrow?: string
  title: ReactNode
  subtitle?: string
  seeAllTo?: string
  books: BookInfo[] | undefined
  isPending: boolean
  error: unknown
  onRetry: () => void
  ranked?: boolean
}

const TRACK = 'flex gap-5 overflow-x-auto scroll-smooth pt-1.5 pb-2 [scrollbar-width:none] motion-reduce:scroll-auto'

function ShelfRow({ id, eyebrow, title, subtitle, seeAllTo, books, isPending, error, onRetry, ranked = false }: ShelfRowProps) {
  const headingId = useId()
  const trackRef = useRef<HTMLOListElement>(null)
  const [edges, setEdges] = useState({ start: true, end: true })

  const measure = useCallback(() => {
    const track = trackRef.current
    if (!track) return
    const start = track.scrollLeft <= 1
    const end = track.scrollLeft + track.clientWidth >= track.scrollWidth - 1
    setEdges((prev) => (prev.start === start && prev.end === end ? prev : { start, end }))
  }, [])

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(track)
    return () => observer.disconnect()
  }, [measure, books])

  function scrollByPage(direction: 1 | -1) {
    const track = trackRef.current
    if (track) track.scrollBy({ left: direction * track.clientWidth * 0.85 })
  }

  const list = ranked ? books?.slice(0, 10) : books

  return (
    <section id={id} aria-labelledby={headingId} className="group/row mt-13 scroll-mt-6">
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          {eyebrow && <p className="mb-1 text-xs font-bold tracking-[1.6px] text-ocean">{eyebrow}</p>}
          <h2 id={headingId} className="text-[28px] font-semibold">
            {title}
          </h2>
          {subtitle && <p className="mt-1">{subtitle}</p>}
        </div>
        {seeAllTo && (
          <Link to={seeAllTo} className="font-semibold whitespace-nowrap text-primary-hover hover:text-foreground">
            See all <span aria-hidden="true">→</span>
          </Link>
        )}
      </div>

      {isPending ? (
        <RowSkeleton ranked={ranked} />
      ) : error ? (
        <ErrorMessage error={error} onRetry={onRetry} />
      ) : !list || list.length === 0 ? (
        <EmptyState message="No books on this shelf yet." />
      ) : (
        <div className="relative">
          <ol ref={trackRef} onScroll={measure} className={TRACK}>
            {list.map((book, index) =>
              ranked ? (
                <RankedCard key={book.externalId} book={book} rank={index + 1} />
              ) : (
                <li key={book.externalId} className="w-36 flex-none">
                  <BookCard book={book} onShelf />
                </li>
              ),
            )}
          </ol>
          {!edges.start && <ArrowButton direction={-1} onClick={() => scrollByPage(-1)} />}
          {!edges.end && <ArrowButton direction={1} onClick={() => scrollByPage(1)} />}
        </div>
      )}
    </section>
  )
}

function RankedCard({ book, rank }: { book: BookInfo; rank: number }) {
  return (
    <li className="flex w-53.5 flex-none items-end">
      <span
        aria-hidden="true"
        className="-mr-3 w-19.5 text-right font-serif text-[150px] leading-[.8] font-bold text-background [-webkit-text-stroke:2px_var(--color-primary)]"
      >
        {rank}
      </span>
      <Link
        to={`/books/${encodeURIComponent(book.externalId)}`}
        aria-label={`${rank}. ${book.title}`}
        className="group relative block w-34 flex-none rounded-sm"
      >
        <BookCover
          title={book.title}
          authors={book.authors}
          coverUrl={book.coverUrl}
          decorative
          className="transition duration-150 group-hover:-translate-y-0.5 group-hover:shadow-book-hover motion-reduce:transition-none motion-reduce:group-hover:translate-y-0"
        />
      </Link>
    </li>
  )
}

function ArrowButton({ direction, onClick }: { direction: 1 | -1; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={direction === -1 ? 'Scroll left' : 'Scroll right'}
      onClick={onClick}
      className={`absolute top-20.5 flex size-12 items-center justify-center rounded-full border border-border bg-surface/95 text-foreground opacity-0 shadow-float transition-opacity duration-200 group-hover/row:opacity-100 focus-visible:opacity-100 motion-reduce:transition-none ${
        direction === -1 ? '-left-5.5' : '-right-5.5'
      }`}
    >
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d={direction === -1 ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'} />
      </svg>
    </button>
  )
}

function RowSkeleton({ ranked }: { ranked: boolean }) {
  return (
    <div className="flex gap-5 overflow-hidden pt-1.5" aria-busy="true" aria-label="Loading books">
      {Array.from({ length: ranked ? 5 : 7 }, (_, i) => (
        <div key={i} className={`flex-none animate-pulse motion-reduce:animate-none ${ranked ? 'ml-16 w-34' : 'w-36'}`}>
          <div className="aspect-2/3 rounded-sm bg-border" />
          {!ranked && (
            <>
              <div className="mt-3 h-3 w-4/5 rounded-sm bg-border" />
              <div className="mt-2 h-2.5 w-1/2 rounded-sm bg-border" />
            </>
          )}
        </div>
      ))}
    </div>
  )
}

export default ShelfRow
