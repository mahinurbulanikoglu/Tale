import { apiRequest } from './client'
import type { Shelf, ShelfPlacement } from './types'

// Backend ShelfRules.MaxSlots ile aynı olmalı.
export const MAX_SHELF_SLOTS = 200

export function getShelf(year: number) {
  return apiRequest<Shelf>(`/api/shelf?year=${year}`)
}

export function placeOnShelf(bookListItemId: number, slotIndex: number) {
  return apiRequest<ShelfPlacement>('/api/shelf', {
    method: 'POST',
    body: JSON.stringify({ bookListItemId, slotIndex }),
  })
}

export function removeFromShelf(placementId: number) {
  return apiRequest<void>(`/api/shelf/${placementId}`, { method: 'DELETE' })
}
