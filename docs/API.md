# Tale API Sözleşmesi

Kaynak: backend kodu (ASP.NET Core Web API). Frontend bu sözleşmeye göre yazılır. Backend'de bir şey değişirse bu dosya güncellenir.

## Genel kurallar
- **Base URL (geliştirme):** `https://localhost:<port>`. Gerçek port `Properties/launchSettings.json` içindedir. Frontend'de `VITE_API_BASE_URL` ile ayarlanır.
- **Swagger:** `/swagger` (yalnızca Development). **Health check:** `GET /health` → `Healthy`.
- **JSON alanları camelCase.** Tarihler ISO 8601 metin (UTC).
- **Kimlik doğrulama: JWT.** Login/Register cevabındaki `token`, korumalı isteklerde `Authorization: Bearer <token>` başlığıyla gönderilir. Token yaklaşık 60 dakika geçerli (backend ayarı). **Refresh token yok:** süre dolunca 401 gelir, kullanıcı yeniden giriş yapar.
- **CORS:** İzinli origin'ler backend'de `Cors:AllowedOrigins` ayarındadır. Geliştirmede `http://localhost:5173` (Vite). Başka bir origin gerekirse backend ayarı değişir.
- **Geliştirmede HTTPS sertifikası:** Tarayıcı `https://localhost:<port>` sertifikasına güvenmiyorsa istekler hata verir. Çözüm: `dotnet dev-certs https --trust` ve tarayıcıda `/swagger` adresini bir kez açıp kabul etmek.

## Hata biçimi
400, 401 (login), 404, 503 ve 500 cevapları şu biçimdedir:
```json
{ "errors": ["Hata mesajı 1", "Hata mesajı 2"] }
```
`errors` her zaman bir string dizisidir.

Durum kodları:
- **400:** doğrulama veya iş kuralı hatası (ör. aynı liste adı, kitap zaten listede)
- **401:** token yok/geçersiz/süresi dolmuş. **Bu durumda gövde boş olabilir**, JSON parse etmeden önce kontrol et. Yanlış şifreli login 401'i `errors` içerir.
- **404:** bulunamadı. Başkasının listesine erişim de 404 döner (varlığı gizlenir).
- **503:** dış kitap servisi (Google Books) şu an kullanılamıyor.
- **500:** beklenmeyen hata, genel bir mesaj döner.

Mesajlar bazen İngilizce (Identity/doğrulama kaynaklı), bazen Türkçe gelebilir. Frontend gelen mesajı olduğu gibi gösterebilir.

## TypeScript tip taslağı
```ts
export interface ApiError { errors: string[] }

export interface AuthResponse {
  token: string;
  expiresAt: string;
  userName: string;
  email: string;
}

export interface BookInfo {
  externalId: string;
  title: string;
  authors: string | null;       // virgülle ayrılmış metin
  description: string | null;   // düz metin (HTML temizlenmiş), uzun olabilir
  coverUrl: string | null;      // https adresi; null olabilir
  category: string | null;
  pageCount: number | null;
  publishedDate: string | null; // "2005" ya da "2005-06-01" gibi serbest biçim
}

export interface PagedResult<T> {
  items: T[];
  totalItems: number;           // Google'dan gelen yaklaşık sayı
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export interface BookList {
  id: number;
  name: string;
  isDefault: boolean;           // true ise yeniden adlandırılamaz/silinemez
  bookCount: number;
  createdAt: string;
}

export interface ListBook {      // liste içindeki kitap
  id: number;                   // YEREL veritabanı id'si (kitabı listeden çıkarırken bu kullanılır)
  externalId: string;
  title: string;
  authors: string | null;
  description: string | null;
  coverUrl: string | null;
  category: string | null;
  pageCount: number | null;
  publishedDate: string | null;
  addedAt: string | null;
}

export interface BookListDetail {
  id: number;
  name: string;
  isDefault: boolean;
  books: ListBook[];
}
```

---

## Auth (herkese açık, token gerekmez)

### POST /api/auth/register
İstek:
```json
{ "userName": "ayse", "email": "ayse@test.com", "password": "Sifre1234" }
```
Kurallar: `userName` 3–50 karakter; `email` geçerli ve benzersiz; `password` en az 8 karakter, en az bir rakam (Identity varsayılanı gereği bir küçük harf de gerekir); büyük harf ve özel karakter zorunlu değil.

Cevap **200** (`AuthResponse`): kayıt başarılıdır ve kullanıcı otomatik giriş yapmış sayılır, ayrıca login çağırmaya gerek yok.
```json
{ "token": "eyJ...", "expiresAt": "2026-12-09T15:00:00Z", "userName": "ayse", "email": "ayse@test.com" }
```
**400:** hata listesi (ör. e-posta zaten kayıtlı, şifre zayıf, alan boş).
Kayıt sırasında kullanıcıya iki varsayılan liste otomatik oluşturulur: **Wants to Read** ve **Read**.

### POST /api/auth/login
İstek: `{ "email": "...", "password": "..." }`
**200** `AuthResponse`. **401** `{ "errors": ["E-posta veya şifre hatalı."] }`.

### GET /api/auth/me (token gerekli)
**200:** `{ "id": "...", "name": "ayse" }`. Token'ın geçerli olup olmadığını denemek için kullanılabilir.

---

## Library (herkese açık, token gerekmez)

Hepsi **GET**. Cevap `PagedResult<BookInfo>`, **kategoriler** ve **tek kitap** hariç.

### GET /api/library/categories
**200:** `["Fiction", "Romance", "Science Fiction", ...]` (backend ayarından gelir).

### GET /api/library/search?q=&page=1&pageSize=20
- `q` en az 2 karakter (kitap adı, yazar vb. serbest arama). Daha kısaysa **400**.
- `pageSize` 1–40 arasında sınırlanır (varsayılan 20).

### GET /api/library/categories/{name}/books?page=1&pageSize=20
- `name`, `/categories` cevabındaki değerlerden biri olmalı (büyük/küçük harf duyarsız). URL'de kodla: `Science Fiction` → `Science%20Fiction`. Geçersiz kategori **400**.

### GET /api/library/popular?page=1&pageSize=12
### GET /api/library/new-releases?page=1&pageSize=12
Library sayfasındaki "Popular" ve "New Releases" bölümleri. **Not:** Google Books gerçek bir popülerlik sıralaması vermez; bunlar ayarlanabilir bir sorgunun alaka ve yayın tarihi sıralamasıdır.

### GET /api/library/books/{externalId}
**200** `BookInfo`. Bulunamazsa **404**.

Ortak notlar:
- Servis kapalıysa **503** (Google'a ulaşılamadı).
- Backend sonuçları yaklaşık 10 dakika önbellekte tutar; aynı istek ikinci kez hızlı döner.
- Sonuç yoksa `items` boş dizidir (hata değildir). Daha fazla sayfa olup olmadığını `hasMore` ile anla; `totalItems` yaklaşık bir değerdir.
- `coverUrl` null olabilir, yer tutucu göster. `authors` null olabilir.

---

## Lists (TOKEN GEREKLİ, `Authorization: Bearer ...`)

Kullanıcı yalnızca kendi listelerini görür. Başkasının liste id'si **404** döner.

### GET /api/lists
**200:** `BookList[]`. Varsayılan listeler ("Wants to Read", "Read") ve ardından kullanıcının oluşturdukları, oluşturulma sırasıyla.

### GET /api/lists/{id}
**200:** `BookListDetail` (kitaplar en son eklenen başta). **404.**

### POST /api/lists
İstek: `{ "name": "Favorilerim" }` (en fazla 100 karakter, kullanıcı başına benzersiz, büyük/küçük harf duyarsız).
**201:** `BookList` (ayrıca `Location` başlığı). **400:** boş ad veya aynı isimde liste var.

### PUT /api/lists/{id}
İstek: `{ "name": "Yeni ad" }`. **200:** `BookList`. **400:** varsayılan listeler yeniden adlandırılamaz, aynı isimde liste var. **404.**

### DELETE /api/lists/{id}
**204.** Varsayılan listeler silinemez (**400**). **404.** Listedeki kitap kayıtları da silinir.

### POST /api/lists/{id}/books
İstek: `{ "externalId": "abc123" }`. Kitap bilgisini **sunucu** Google'dan çeker; frontend yalnızca `externalId` gönderir.
**200:** `ListBook`. **400:** `"Bu kitap zaten listede."`. **404:** liste veya kitap bulunamadı. **503:** kitap servisi kapalı.

### DELETE /api/lists/{id}/books/{bookId}
**DİKKAT:** `bookId`, `ListBook.id` değeridir (yerel veritabanı id'si), **`externalId` değil.**
**204.** **404:** liste veya kitap bulunamadı.

Notlar:
- "Bu kitap hangi listelerde?" sorgusu yok. "Listeye ekle" penceresi önce `GET /api/lists` ile listeleri gösterir; ekleme sırasında kitap zaten varsa 400 dönen mesajı kullanıcıya göster.

---

## Akış örnekleri

**Giriş yapmadan listeye ekleme:** kullanıcı "Listeye ekle"ye basar → token yok → `/login?returnUrl=/books/abc123` → giriş başarılı → `returnUrl`'e dön → tekrar "Listeye ekle" → `GET /api/lists` → liste seç → `POST /api/lists/{id}/books`.

**Token süresi dolmuş:** herhangi bir korumalı istek 401 döner → token'ı sil → `/login?returnUrl=...`.

## Backend'e ileride eklenebilecekler (gerekirse)
- Kitabın kullanıcının hangi listelerinde olduğunu döndüren endpoint
- Şifre sıfırlama, e-posta doğrulama
- Refresh token
- Gerçek "çok okunan" kaynağı (ör. Open Library trend listesi)
