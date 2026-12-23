import { MAX_SHELF_SLOTS } from '../../api/shelf'
import type { PendingShelfBook } from '../../api/types'
import type { useShelf } from '../../hooks/useShelf'
import ErrorMessage from '../ErrorMessage'
import CloseIcon from './CloseIcon'
import SpineCover from './SpineCover'

type ShelfPanelProps = {
  id: string
  year: number
  years: number[]
  onYearChange: (year: number) => void
  shelf: ReturnType<typeof useShelf>
  placingId: number | null
  onPlace: (book: PendingShelfBook) => void
  onClose: () => void
}

function ShelfPanel({ id, year, years, onYearChange, shelf, placingId, onPlace, onClose }: ShelfPanelProps) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="absolute top-20 right-4 bottom-4 z-20 flex w-[min(380px,calc(100%-2rem))] flex-col overflow-y-auto overscroll-contain rounded-2xl border border-gold-light/35 bg-night-deep/92 p-5 text-surface shadow-float [scrollbar-color:var(--color-ocean)_transparent] scrollbar-thin"
    >
      <div className="flex items-center justify-between gap-4">
        <h2 id={`${id}-title`} className="font-serif text-2xl font-semibold text-surface">
          My shelves
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close my shelves"
          className="grid size-11 flex-none place-items-center rounded-full border border-surface/20 hover:bg-surface/10"
        >
          <CloseIcon />
        </button>
      </div>

      <div role="group" aria-label="Year" className="mt-3 flex gap-1.5 rounded-full bg-surface/8 p-1">
        {years.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => onYearChange(option)}
            aria-pressed={option === year}
            className={`h-10 flex-1 rounded-full font-bold ${
              option === year ? 'bg-primary-hover text-primary-foreground' : 'text-on-night hover:bg-surface/10'
            }`}
          >
            {option}
          </button>
        ))}
      </div>

      {shelf.isPending ? (
        <PanelSkeleton />
      ) : shelf.error ? (
        <div className="mt-5 text-foreground">
          <ErrorMessage error={shelf.error} onRetry={() => void shelf.refetch()} />
        </div>
      ) : (
        <ShelfSummary
          year={year}
          placedCount={shelf.data.placed.length}
          pending={shelf.data.pending}
          placingId={placingId}
          onPlace={onPlace}
        />
      )}
    </section>
  )
}

type ShelfSummaryProps = {
  year: number
  placedCount: number
  pending: PendingShelfBook[]
  placingId: number | null
  onPlace: (book: PendingShelfBook) => void
}

function ShelfSummary({ year, placedCount, pending, placingId, onPlace }: ShelfSummaryProps) {
  const full = placedCount >= MAX_SHELF_SLOTS

  return (
    <>
      <p className="mt-5 font-serif text-[40px] leading-none font-semibold">{placedCount}</p>
      <p className="mt-1.5 text-on-night-soft">
        {placedCount === 1 ? 'book' : 'books'} on your {year} shelves
      </p>
      {full && <p className="mt-3 text-sm font-semibold text-gold-light">Your {year} shelves are full.</p>}

      <h3 className="mt-6 mb-2.5 font-serif text-lg font-semibold text-surface">Waiting to be shelved</h3>
      {pending.length === 0 ? (
        <p className="text-[15px] text-on-night-soft">
          {placedCount > 0
            ? 'Everything is on the shelf. Books you add to your Read list will wait here.'
            : 'Finish a book, add it to your Read list, and it will wait for you here.'}
        </p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {pending.map((item) => {
            const placing = placingId === item.bookListItemId
            return (
              <li key={item.bookListItemId} className="flex items-center gap-3 rounded-xl bg-surface/5 p-2">
                <SpineCover title={item.book.title} coverUrl={item.book.coverUrl} className="h-12 w-8" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{item.book.title}</p>
                  <p className="truncate text-[13px] text-on-night-soft">{item.book.authors ?? 'Unknown author'}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onPlace(item)}
                  disabled={placingId !== null || full}
                  aria-label={`Place ${item.book.title} on the shelf`}
                  className="h-10 flex-none rounded-full bg-primary-hover px-3.5 text-sm font-bold whitespace-nowrap text-primary-foreground hover:bg-primary disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {placing ? 'Placing…' : 'Place on shelf'}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}

function PanelSkeleton() {
  return (
    <div className="mt-5 flex flex-col gap-3" aria-label="Loading your shelves" role="status">
      <div className="h-10 w-16 animate-pulse rounded-md bg-surface/10 motion-reduce:animate-none" />
      <div className="h-4 w-40 animate-pulse rounded-sm bg-surface/10 motion-reduce:animate-none" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="mt-2 h-16 animate-pulse rounded-xl bg-surface/5 motion-reduce:animate-none" />
      ))}
    </div>
  )
}

export default ShelfPanel
