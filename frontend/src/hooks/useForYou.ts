import { useQueries } from '@tanstack/react-query'
import { getList } from '../api/lists'
import { useAuth } from '../auth/useAuth'
import { useSearchPreview } from './useLibrary'
import { useLists } from './useLists'

// "Because you saved …": varsayılan listelere en son eklenen kitabın yazarından öneriler.
export function useForYou() {
  const { user } = useAuth()
  const lists = useLists(Boolean(user))
  const defaults = (lists.data ?? []).filter((list) => list.isDefault && list.bookCount > 0)

  const details = useQueries({
    queries: defaults.map((list) => ({
      queryKey: ['lists', list.id],
      queryFn: () => getList(list.id),
      staleTime: 0,
    })),
  })

  const saved = details.flatMap((detail) => detail.data?.books ?? [])
  const seed = saved
    .filter((book) => book.authors)
    .sort((a, b) => (b.addedAt ?? '').localeCompare(a.addedAt ?? ''))[0]
  const author = seed?.authors?.split(',')[0].trim() ?? ''

  const preview = useSearchPreview(author)
  const savedIds = new Set(saved.map((book) => book.externalId))
  const books = preview.data?.items.filter((book) => !savedIds.has(book.externalId))

  return {
    seed,
    author,
    books,
    isPending: preview.isPending,
    error: preview.error,
    refetch: preview.refetch,
  }
}
