import type { BookInfo } from '../api/types'
import BookCard from './BookCard'
import EmptyState from './EmptyState'
import ErrorMessage from './ErrorMessage'

type BookGridProps = {
  books: BookInfo[] | undefined
  isPending: boolean
  error: unknown
  /** İlk sayfa yüklenemediyse baştan dene. */
  onRetry: () => void
  hasMore: boolean
  isLoadingMore: boolean
  /** "Load more" ya da sonraki sayfa hatasında "Try again". */
  onLoadMore: () => void
  emptyMessage: string
  emptyHint?: string
}

// Ekran genişledikçe sütun sayısı kendiliğinden artar (her kart en az 8rem = 128px).
const GRID = 'grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-x-5 gap-y-8'
const SKELETON_COUNT = 12

/** Arama ve kategori sonuçları: kitap ızgarası + "Load more". Üç durumu kendisi gösterir. */
function BookGrid({
  books,
  isPending,
  error,
  onRetry,
  hasMore,
  isLoadingMore,
  onLoadMore,
  emptyMessage,
  emptyHint,
}: BookGridProps) {
  if (isPending) return <GridSkeleton />

  // Hiç veri yokken hata: ilk sayfa yüklenemedi.
  if (!books) return <ErrorMessage error={error} onRetry={onRetry} />

  if (books.length === 0) return <EmptyState message={emptyMessage} hint={emptyHint} />

  return (
    <div>
      <ul className={GRID}>
        {books.map((book) => (
          <li key={book.externalId}>
            <BookCard book={book} />
          </li>
        ))}
      </ul>

      <div className="mt-10 flex justify-center">
        {error ? (
          // Veri var ama sonraki sayfa yüklenemedi: eldekiler kalır, yalnızca o sayfa tekrar denenir.
          <ErrorMessage error={error} onRetry={onLoadMore} />
        ) : (
          hasMore && (
            <button
              type="button"
              onClick={onLoadMore}
              disabled={isLoadingMore}
              className="h-11 rounded-full border border-primary-hover px-7 font-semibold text-primary-hover transition-colors hover:bg-primary-hover hover:text-primary-foreground disabled:cursor-wait disabled:opacity-60"
            >
              {isLoadingMore ? 'Loading…' : 'Load more'}
            </button>
          )
        )}
      </div>
    </div>
  )
}

function GridSkeleton() {
  return (
    <div className={GRID} aria-busy="true" aria-label="Loading books">
      {Array.from({ length: SKELETON_COUNT }, (_, i) => (
        <div key={i} className="animate-pulse motion-reduce:animate-none">
          <div className="aspect-2/3 rounded-sm bg-border" />
          <div className="mt-3 h-3 w-4/5 rounded-sm bg-border" />
          <div className="mt-2 h-2.5 w-1/2 rounded-sm bg-border" />
        </div>
      ))}
    </div>
  )
}

export default BookGrid
