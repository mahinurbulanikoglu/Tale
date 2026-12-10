import { useId } from 'react'
import type { BookInfo } from '../api/types'
import BookCard from './BookCard'
import ErrorMessage from './ErrorMessage'

type BookShelfProps = {
  title: string
  books: BookInfo[] | undefined
  isPending: boolean
  error: unknown
  onRetry: () => void
}

// Kart genişliği: mobilde ~3 kapak, büyük ekranda daha geniş.
const CARD_WIDTH = 'w-28 flex-none snap-start sm:w-32 lg:w-36'
// Yatay kaydırılan raf satırı. gap-5 (20px), BookCard'daki raf çizgisinin taşma payıyla aynı.
const ROW = 'flex gap-5 overflow-x-auto snap-x snap-mandatory pt-1 pb-3 [scrollbar-width:thin]'

const SKELETON_COUNT = 7

/** Başlıklı yatay kitap rafı. Yükleniyor / boş / hata durumlarını kendisi gösterir. */
function BookShelf({ title, books, isPending, error, onRetry }: BookShelfProps) {
  // useId: sayfada benzersiz bir id üretir; başlığı bölüme bağlamak için (erişilebilirlik).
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
        <EmptyShelf />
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

/** Yüklenirken kapak biçiminde yanıp sönen kutular: düzen kaymaz. */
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

function EmptyShelf() {
  return (
    <div className="flex items-center gap-3 py-8">
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" className="fill-accent">
        <path d="M12 2l1.8 8.2L22 12l-8.2 1.8L12 22l-1.8-8.2L2 12l8.2-1.8z" />
      </svg>
      <p>No books on this shelf yet.</p>
    </div>
  )
}

export default BookShelf
