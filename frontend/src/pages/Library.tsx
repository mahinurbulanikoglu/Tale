import type { BookInfo } from '../api/types'
import BookCard from '../components/BookCard'
import { usePopular } from '../hooks/useLibrary'

// GEÇİCİ: BookCard'ı denemek için. Sonraki adımlarda BookShelf ve gerçek düzenle değişecek.
const SAMPLE_NO_COVER: BookInfo = {
  externalId: 'sample-no-cover',
  title: 'The Book Without a Cover',
  authors: 'Placeholder Preview',
  description: null,
  coverUrl: null,
  category: null,
  pageCount: null,
  publishedDate: null,
}

function Library() {
  const { data, isPending, isError, error, refetch } = usePopular()

  return (
    <div>
      <h1 className="text-3xl font-semibold">Library</h1>
      <h2 className="mt-10 mb-4 text-2xl font-semibold">Popular</h2>

      {isPending && <p>Loading books…</p>}

      {isError && (
        <div>
          <p>{error.message}</p>
          <button onClick={() => refetch()} className="mt-2 underline">
            Try again
          </button>
        </div>
      )}

      {data && (
        <div className="flex gap-5 overflow-x-auto pb-2">
          {[SAMPLE_NO_COVER, ...data.items].map((book) => (
            <div key={book.externalId} className="w-28 flex-none sm:w-32 lg:w-36">
              <BookCard book={book} onShelf />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default Library
