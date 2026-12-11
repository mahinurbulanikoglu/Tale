import { apiRequest } from './client'
import type { BookInfo, PagedResult } from './types'

export function getCategories() {
  return apiRequest<string[]>('/api/library/categories')
}

export function getPopular(page = 1, pageSize = 12) {
  return apiRequest<PagedResult<BookInfo>>(`/api/library/popular?${pageQuery(page, pageSize)}`)
}

export function getNewReleases(page = 1, pageSize = 12) {
  return apiRequest<PagedResult<BookInfo>>(`/api/library/new-releases?${pageQuery(page, pageSize)}`)
}

export function searchBooks(q: string, page = 1, pageSize = 20) {
  const params = new URLSearchParams({ q, page: String(page), pageSize: String(pageSize) })
  return apiRequest<PagedResult<BookInfo>>(`/api/library/search?${params}`)
}

export function getBooksByCategory(name: string, page = 1, pageSize = 20) {
  return apiRequest<PagedResult<BookInfo>>(
    `/api/library/categories/${encodeURIComponent(name)}/books?${pageQuery(page, pageSize)}`,
  )
}

export function getBook(externalId: string) {
  return apiRequest<BookInfo>(`/api/library/books/${encodeURIComponent(externalId)}`)
}

function pageQuery(page: number, pageSize: number) {
  return new URLSearchParams({ page: String(page), pageSize: String(pageSize) })
}
