// Backend DTO'larının TypeScript karşılıkları (JSON alanları camelCase).
// Kaynak: Core/Tale.Application/DTOs ve docs/API.md

/** Tüm hata cevaplarının gövdesi. (İstisna: token yokken 401 gövdesi boş gelebilir.) */
export interface ApiErrorBody {
  errors: string[]
}

/** BookInfoDto: Google Books'tan gelen kitap bilgisi. */
export interface BookInfo {
  externalId: string
  title: string
  authors: string | null // virgülle ayrılmış metin
  description: string | null // düz metin, uzun olabilir
  coverUrl: string | null // null ise yer tutucu göster
  category: string | null
  pageCount: number | null
  publishedDate: string | null // "2005" ya da "2005-06-01" gibi serbest biçim
}

/** PagedResult<T>: sayfalı liste cevabı. */
export interface PagedResult<T> {
  items: T[]
  totalItems: number // Google'dan gelen yaklaşık sayı
  page: number
  pageSize: number
  hasMore: boolean
}
