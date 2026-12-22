import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  addBookToList,
  createList,
  deleteList,
  getList,
  getLists,
  removeBookFromList,
  renameList,
} from '../api/lists'

// Tüm anahtarlar 'lists' ile başlar; çıkışta AuthProvider bunları siler.
const LISTS_KEY = ['lists'] as const

export function useLists(enabled = true) {
  return useQuery({ queryKey: LISTS_KEY, queryFn: getLists, staleTime: 0, enabled })
}

export function useList(id: number) {
  return useQuery({ queryKey: [...LISTS_KEY, id], queryFn: () => getList(id), staleTime: 0 })
}

function useListsMutation<TVariables, TResult>(mutationFn: (variables: TVariables) => Promise<TResult>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: LISTS_KEY }),
  })
}

export function useCreateList() {
  return useListsMutation((name: string) => createList(name))
}

export function useRenameList() {
  return useListsMutation(({ id, name }: { id: number; name: string }) => renameList(id, name))
}

export function useDeleteList() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => deleteList(id),
    onSuccess: (_, id) => {
      // Silinen listenin detayı yeniden istenip 404 vermesin.
      queryClient.removeQueries({ queryKey: [...LISTS_KEY, id] })
      void queryClient.invalidateQueries({ queryKey: LISTS_KEY, exact: true })
    },
  })
}

export function useAddBookToList() {
  return useListsMutation(({ listId, externalId }: { listId: number; externalId: string }) =>
    addBookToList(listId, externalId),
  )
}

export function useRemoveBookFromList() {
  return useListsMutation(({ listId, bookId }: { listId: number; bookId: number }) =>
    removeBookFromList(listId, bookId),
  )
}
