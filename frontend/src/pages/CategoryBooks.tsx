import { useParams } from 'react-router'
import BackLink from '../components/BackLink'
import BookGrid from '../components/BookGrid'
import { useCategoryBooks } from '../hooks/useLibrary'

/** /library/category/:name : bir kategorideki kitaplar. */
function CategoryBooks() {
  // useParams: adresteki :name gibi parçaları okur. React Router kodlanmış metni (%20) çözer.
  const { name = '' } = useParams()
  const books = useCategoryBooks(name)

  return (
    <div>
      <BackLink to="/library" label="Library" />

      <h1 className="mt-4 text-3xl font-semibold md:text-4xl">{name}</h1>
      <p className="mt-2 mb-8 text-lg">Books from the {name} shelves.</p>

      <BookGrid
        books={books.data}
        isPending={books.isPending}
        error={books.error}
        onRetry={() => books.refetch()}
        hasMore={books.hasNextPage}
        isLoadingMore={books.isFetchingNextPage}
        onLoadMore={() => books.fetchNextPage()}
        emptyMessage="No books in this category yet."
      />
    </div>
  )
}

export default CategoryBooks
