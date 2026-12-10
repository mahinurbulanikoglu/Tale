import { QueryClient } from '@tanstack/react-query'
import { ApiError } from '../api/client'

// TanStack Query'nin ortak ayarları: API'den gelen veriyi önbellekte tutar,
// yükleniyor / hata durumlarını bizim yerimize takip eder.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Veri 5 dakika "taze" sayılır; bu sürede aynı ekrana dönünce yeniden istenmez.
      staleTime: 5 * 60 * 1000,
      // Sekmeye geri dönünce otomatik yeniden çekme.
      refetchOnWindowFocus: false,
      // 4xx hatalarını (ör. 400, 404) tekrar denemek anlamsız; diğerlerinde en fazla 2 kez dene.
      retry: (failureCount, error) => {
        if (error instanceof ApiError && error.status >= 400 && error.status < 500) return false
        return failureCount < 2
      },
    },
  },
})
