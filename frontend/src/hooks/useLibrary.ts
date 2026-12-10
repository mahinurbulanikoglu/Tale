import { useInfiniteQuery, useQuery, type InfiniteData } from '@tanstack/react-query'
import { getBook, getBooksByCategory, getCategories, getNewReleases, getPopular, searchBooks } from '../api/library'
import type { BookInfo, PagedResult } from '../api/types'

// Hook: "use" ile başlayan, bileşenlerde çağrılan yeniden kullanılabilir fonksiyon.
// useQuery bize { data, isPending, isError, error, refetch } gibi alanlar verir.
// queryKey önbellekteki adresidir: aynı anahtar = aynı veri, tekrar istek atılmaz.

export function useCategories() {
  return useQuery({
    queryKey: ['library', 'categories'],
    queryFn: getCategories,
    staleTime: Infinity, // kategoriler backend ayarından gelir, oturum boyunca değişmez
  })
}

export function usePopular() {
  return useQuery({
    queryKey: ['library', 'popular'],
    queryFn: () => getPopular(),
  })
}

export function useNewReleases() {
  return useQuery({
    queryKey: ['library', 'new-releases'],
    queryFn: () => getNewReleases(),
  })
}

export function useBook(externalId: string) {
  return useQuery({
    queryKey: ['library', 'book', externalId],
    queryFn: () => getBook(externalId),
  })
}

// --- Sayfalı sonuçlar ("Load more") ---
// useInfiniteQuery sayfaları tek tek çeker ve hepsini data.pages içinde saklar.
// fetchNextPage() bir sonraki sayfayı ister; hasNextPage daha sayfa olup olmadığını söyler.

export const MIN_QUERY_LENGTH = 2 // API kuralı: arama en az 2 karakter
const RESULTS_PAGE_SIZE = 20

type BookPage = PagedResult<BookInfo>

// Sonraki sayfa numarası; yoksa undefined (= "Load more" gizlenir).
// Google'ın toplam sayısı yaklaşık olduğundan boş gelen sayfada da dururuz.
function nextPageParam(lastPage: BookPage) {
  return lastPage.hasMore && lastPage.items.length > 0 ? lastPage.page + 1 : undefined
}

// Sayfaları tek listede birleştirir. Google bazen aynı kitabı iki sayfada döndürür; tekrarı atarız.
function mergePages(data: InfiniteData<BookPage>): BookInfo[] {
  const seen = new Set<string>()
  const books: BookInfo[] = []
  for (const page of data.pages) {
    for (const book of page.items) {
      if (seen.has(book.externalId)) continue
      seen.add(book.externalId)
      books.push(book)
    }
  }
  return books
}

export function useSearchBooks(query: string) {
  return useInfiniteQuery({
    queryKey: ['library', 'search', query],
    queryFn: ({ pageParam }) => searchBooks(query, pageParam, RESULTS_PAGE_SIZE),
    initialPageParam: 1,
    getNextPageParam: nextPageParam,
    select: mergePages, // data artık sayfalar değil, düz kitap listesi
    enabled: query.length >= MIN_QUERY_LENGTH, // kısa aramada hiç istek atma
  })
}

export function useCategoryBooks(name: string) {
  return useInfiniteQuery({
    queryKey: ['library', 'category', name],
    queryFn: ({ pageParam }) => getBooksByCategory(name, pageParam, RESULTS_PAGE_SIZE),
    initialPageParam: 1,
    getNextPageParam: nextPageParam,
    select: mergePages,
  })
}
