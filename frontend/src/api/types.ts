export interface ApiErrorBody {
  errors: string[]
}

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

export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest {
  userName: string
  email: string
  password: string
}

export interface AuthResponse {
  token: string
  expiresAt: string // ISO 8601, UTC
  userName: string
  email: string
}

export interface BookList {
  id: number
  name: string
  isDefault: boolean
  bookCount: number
  createdAt: string
}

export interface ListBook extends BookInfo {
  // Yerel veritabanı id'si: listeden çıkarırken externalId değil bu kullanılır.
  id: number
  addedAt: string | null
}

export interface BookListDetail {
  id: number
  name: string
  isDefault: boolean
  books: ListBook[]
}

export interface PagedResult<T> {
  items: T[]
  totalItems: number // Google'dan gelen yaklaşık sayı
  page: number
  pageSize: number
  hasMore: boolean
}

export interface ShelfPlacement {
  id: number
  slotIndex: number
  bookListItemId: number
  book: ListBook
}

export interface PendingShelfBook {
  bookListItemId: number
  book: ListBook
}

export interface Shelf {
  year: number
  placed: ShelfPlacement[]
  pending: PendingShelfBook[] // o yıl Read'e eklenip henüz rafa konmamış kitaplar
}
