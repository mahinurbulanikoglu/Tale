import { useSearchParams } from 'react-router'
import BackLink from '../components/BackLink'
import BookGrid from '../components/BookGrid'
import EmptyState from '../components/EmptyState'
import SearchBar from '../components/SearchBar'
import { MIN_QUERY_LENGTH, useSearchBooks } from '../hooks/useLibrary'

/** /library/search?q=... : arama sonuçları. */
function SearchResults() {
  // useSearchParams: adresteki ?q=... gibi sorgu parametrelerini okur.
  const [searchParams] = useSearchParams()
  const query = (searchParams.get('q') ?? '').trim()
  const search = useSearchBooks(query)
  const tooShort = query.length < MIN_QUERY_LENGTH

  return (
    <div>
      <BackLink to="/library" label="Library" />

      <div className="mt-4 mb-8">
        {/* key: arama değişince SearchBar sıfırlanıp yeni aramayı göstersin diye. */}
        <SearchBar key={query} initialQuery={query} />
      </div>

      {tooShort ? (
        <EmptyState
          message={`Type at least ${MIN_QUERY_LENGTH} characters to search.`}
          hint="Try a book title or an author's name."
        />
      ) : (
        <>
          <h1 className="mb-6 text-3xl font-semibold md:text-4xl">Results for “{query}”</h1>
          <BookGrid
            books={search.data}
            isPending={search.isPending}
            error={search.error}
            onRetry={() => search.refetch()}
            hasMore={search.hasNextPage}
            isLoadingMore={search.isFetchingNextPage}
            onLoadMore={() => search.fetchNextPage()}
            emptyMessage={`No books found for “${query}”.`}
            emptyHint="Check the spelling, or try another title or author."
          />
        </>
      )}
    </div>
  )
}

export default SearchResults
