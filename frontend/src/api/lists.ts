import { apiRequest } from './client'
import type { BookList, BookListDetail, ListBook } from './types'

export function getLists() {
  return apiRequest<BookList[]>('/api/lists')
}

export function getList(id: number) {
  return apiRequest<BookListDetail>(`/api/lists/${id}`)
}

export function createList(name: string) {
  return apiRequest<BookList>('/api/lists', { method: 'POST', body: JSON.stringify({ name }) })
}

export function renameList(id: number, name: string) {
  return apiRequest<BookList>(`/api/lists/${id}`, { method: 'PUT', body: JSON.stringify({ name }) })
}

export function deleteList(id: number) {
  return apiRequest<void>(`/api/lists/${id}`, { method: 'DELETE' })
}

export function addBookToList(listId: number, externalId: string) {
  return apiRequest<ListBook>(`/api/lists/${listId}/books`, {
    method: 'POST',
    body: JSON.stringify({ externalId }),
  })
}

export function removeBookFromList(listId: number, bookId: number) {
  return apiRequest<void>(`/api/lists/${listId}/books/${bookId}`, { method: 'DELETE' })
}
