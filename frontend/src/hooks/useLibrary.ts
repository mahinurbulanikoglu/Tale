import { useInfiniteQuery, useQuery, type InfiniteData } from '@tanstack/react-query'
import { getBook, getBooksByCategory, getCategories, getNewReleases, getPopular, searchBooks } from '../api/library'
import type { BookInfo, PagedResult } from '../api/types'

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

export const MIN_QUERY_LENGTH = 2 // API kuralı: arama en az 2 karakter
const RESULTS_PAGE_SIZE = 20

type BookPage = PagedResult<BookInfo>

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

const PREVIEW_SIZE = 12

// Library sayfasındaki raf satırları: yalnızca ilk sayfa.
export function useCategoryPreview(name: string) {
  return useQuery({
    queryKey: ['library', 'category-preview', name],
    queryFn: () => getBooksByCategory(name, 1, PREVIEW_SIZE),
  })
}

export function useSearchPreview(query: string) {
  return useQuery({
    queryKey: ['library', 'search-preview', query],
    queryFn: () => searchBooks(query, 1, PREVIEW_SIZE),
    enabled: query.length >= MIN_QUERY_LENGTH,
  })
}
