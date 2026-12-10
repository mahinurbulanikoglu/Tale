import BookShelf from '../components/BookShelf'
import { useNewReleases, usePopular } from '../hooks/useLibrary'

// Library sayfası. Arama ve kategoriler sonraki adımlarda eklenecek.
function Library() {
  const popular = usePopular()
  const newReleases = useNewReleases()

  return (
    <div>
      <h1 className="text-3xl font-semibold">Library</h1>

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
