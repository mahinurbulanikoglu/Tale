import { useEffect } from 'react'
import { useLocation } from 'react-router'
import LibraryHero from '../components/library/LibraryHero'
import ShelfRow from '../components/library/ShelfRow'
import { useForYou } from '../hooks/useForYou'
import { useCategories, useCategoryPreview, useNewReleases, usePopular } from '../hooks/useLibrary'

// Her satır ayrı bir Google isteği; sayfayı hafif tutmak için dört tür.
// İlk tür (Fiction) atlanır: backend'deki popüler sorgusu da subject:fiction, Top 10 ile aynı kitaplar gelir.
const GENRE_ROWS = 4

function Library() {
  const popular = usePopular()
  const newReleases = useNewReleases()
  const categories = useCategories()
  const { hash } = useLocation()

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
  }, [hash])

  return (
    <div>
      <LibraryHero />
      <ForYouRow />

      <ShelfRow
        id="top-10"
        title="Top 10"
        subtitle="The most popular picks in the catalogue"
        ranked
        books={popular.data?.items}
        isPending={popular.isPending}
        error={popular.error}
        onRetry={() => popular.refetch()}
      />

      <ShelfRow
        id="new-releases"
        title="New Releases"
        subtitle="Fresh off the press"
        books={newReleases.data?.items}
        isPending={newReleases.isPending}
        error={newReleases.error}
        onRetry={() => newReleases.refetch()}
      />

      {categories.data?.slice(1, 1 + GENRE_ROWS).map((name) => <GenreRow key={name} name={name} />)}
    </div>
  )
}

function ForYouRow() {
  const forYou = useForYou()
  if (!forYou.seed) return null

  return (
    <ShelfRow
      eyebrow="FOR YOU"
      title={<>Because you saved “{forYou.seed.title}”</>}
      subtitle={`More from ${forYou.author}`}
      books={forYou.books}
      isPending={forYou.isPending}
      error={forYou.error}
      onRetry={() => forYou.refetch()}
    />
  )
}

function GenreRow({ name }: { name: string }) {
  const books = useCategoryPreview(name)
  return (
    <ShelfRow
      title={name}
      seeAllTo={`/library/category/${encodeURIComponent(name)}`}
      books={books.data?.items}
      isPending={books.isPending}
      error={books.error}
      onRetry={() => books.refetch()}
    />
  )
}

export default Library
