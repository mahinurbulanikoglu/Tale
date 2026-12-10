import BookShelf from '../components/BookShelf'
import CategoryRow from '../components/CategoryRow'
import SearchBar from '../components/SearchBar'
import { useNewReleases, usePopular } from '../hooks/useLibrary'

// Library sayfası: arama, kategoriler, Popular ve New Releases rafları.
function Library() {
  const popular = usePopular()
  const newReleases = useNewReleases()

  return (
    <div>
      <section className="pt-6">
        <h1 className="text-4xl leading-tight font-semibold md:text-5xl">Find your next story</h1>
        <p className="mt-2.5 mb-6 text-lg">Search by title or author, or wander through the shelves below.</p>
        <SearchBar />
      </section>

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
