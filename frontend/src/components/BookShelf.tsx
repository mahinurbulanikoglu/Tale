import { useId } from 'react'
import type { BookInfo } from '../api/types'
import BookCard from './BookCard'
import EmptyState from './EmptyState'
import ErrorMessage from './ErrorMessage'

type BookShelfProps = {
  title: string
  books: BookInfo[] | undefined
  isPending: boolean
  error: unknown
  onRetry: () => void
}

const CARD_WIDTH = 'w-28 flex-none snap-start sm:w-32 lg:w-36'
const ROW = 'flex gap-5 overflow-x-auto snap-x snap-mandatory pt-1 pb-3 [scrollbar-width:thin]'

const SKELETON_COUNT = 7

function BookShelf({ title, books, isPending, error, onRetry }: BookShelfProps) {
  const headingId = useId()

  return (
    <section aria-labelledby={headingId} className="mt-12">
      <h2 id={headingId} className="mb-4 text-2xl font-semibold">
        {title}
      </h2>

      {isPending ? (
        <ShelfSkeleton />
      ) : error ? (
        <ErrorMessage error={error} onRetry={onRetry} />
      ) : !books || books.length === 0 ? (
        <EmptyState message="No books on this shelf yet." />
      ) : (
        <ul className={ROW}>
          {books.map((book) => (
            <li key={book.externalId} className={CARD_WIDTH}>
              <BookCard book={book} onShelf />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function ShelfSkeleton() {
  return (
    <div className={ROW} aria-busy="true" aria-label="Loading books">
      {Array.from({ length: SKELETON_COUNT }, (_, i) => (
        <div key={i} className={`${CARD_WIDTH} animate-pulse motion-reduce:animate-none`}>
          <div className="aspect-2/3 rounded-sm bg-border" />
          <div className="-mr-5 h-2 bg-border" />
          <div className="mt-3 h-3 w-4/5 rounded-sm bg-border" />
          <div className="mt-2 h-2.5 w-1/2 rounded-sm bg-border" />
        </div>
      ))}
    </div>
  )
}

export default BookShelf
