import { useQuery } from '@tanstack/react-query'
import { getCategories, getNewReleases, getPopular } from '../api/library'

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
