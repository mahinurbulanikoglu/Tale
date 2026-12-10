import BookShelf from '../components/BookShelf'
import CategoryRow from '../components/CategoryRow'
import { useNewReleases, usePopular } from '../hooks/useLibrary'

// Library sayfası. Arama sonraki adımda eklenecek.
function Library() {
  const popular = usePopular()
  const newReleases = useNewReleases()

  return (
    <div>
      <h1 className="text-3xl font-semibold">Library</h1>

      <CategoryRow />

      <BookShelf
        title="Popular"
        books={popular.data?.items}
        isPending={popular.isPending}
        error={popular.error}
        onRetry={() => popular.refetch()}
      />

      <BookShelf
        title="New Releases"
        books={newReleases.data?.items}
        isPending={newReleases.isPending}
        error={newReleases.error}
        onRetry={() => newReleases.refetch()}
      />
    </div>
  )
}

export default Library
