import { apiRequest } from './client'
import type { BookInfo, PagedResult } from './types'

// /api/library uç noktaları. Hepsi herkese açık (token gerekmez).

/** Kategori adları, ör. ["Fiction", "Romance", ...] */
export function getCategories() {
  return apiRequest<string[]>('/api/library/categories')
}

export function getPopular(page = 1, pageSize = 12) {
  return apiRequest<PagedResult<BookInfo>>(`/api/library/popular?${pageQuery(page, pageSize)}`)
}

export function getNewReleases(page = 1, pageSize = 12) {
  return apiRequest<PagedResult<BookInfo>>(`/api/library/new-releases?${pageQuery(page, pageSize)}`)
}

/** q en az 2 karakter olmalı; daha kısaysa API 400 döner. */
export function searchBooks(q: string, page = 1, pageSize = 20) {
  const params = new URLSearchParams({ q, page: String(page), pageSize: String(pageSize) })
  return apiRequest<PagedResult<BookInfo>>(`/api/library/search?${params}`)
}

/** name, getCategories() cevabındaki değerlerden biri olmalı. */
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
