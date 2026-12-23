import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getShelf, placeOnShelf, removeFromShelf } from '../api/shelf'
import type { ShelfPlacement } from '../api/types'
import { SLOT_FILL_ORDER } from '../components/room/slotOrder'

// 'lists' ile başlar: listeler değişince raf da tazelenir, çıkışta silinir.
const shelfKey = (year: number) => ['lists', 'shelf', year] as const

export function useShelf(year: number) {
  return useQuery({ queryKey: shelfKey(year), queryFn: () => getShelf(year), staleTime: 0 })
}

export function usePlaceOnShelf(year: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ bookListItemId, slotIndex }: { bookListItemId: number; slotIndex: number }) =>
      placeOnShelf(bookListItemId, slotIndex),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: shelfKey(year) }),
  })
}

export function useRemoveFromShelf(year: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (placementId: number) => removeFromShelf(placementId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: shelfKey(year) }),
  })
}

// Kameradan görünen yerler önce dolar; yeni kitap kahve makinesinin arkasında kaybolmaz.
export function firstFreeSlot(placed: ShelfPlacement[]): number | null {
  const taken = new Set(placed.map((p) => p.slotIndex))
  return SLOT_FILL_ORDER.find((slot) => !taken.has(slot)) ?? null
}
