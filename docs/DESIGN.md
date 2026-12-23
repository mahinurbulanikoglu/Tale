# Tasarım Notları

**Durum:** Tasarım dili kullanıcı tarafından belirlendi (2026-12-10). Yeni bir renk, font veya tarz kararı gerekiyorsa önce bu dosyaya işlenir.

## Tasarım dili: Vintage Literary Bohemian + Celestial
Kullanıcıya **kendi büyülü kütüphanesini keşfediyormuş** hissi vermek. Açılış ekranındaki büyülü kütüphane ve yıldızlı gökyüzü atmosferi korunur; uygulamanın geri kalanı sıcak krem, parşömen ve kahve tonları üzerine kurulur.

- **Sıcak, nostaljik, sofistike, biraz gizemli.** Eski bir kitapçı, parşömen, şömine başında okuma.
- **Aşırı süslü, karmaşık veya karanlık değil.** Süsleme az ve zarif; arayüz önce okunaklı ve kolay gezilebilir.
- **Modern ve kullanıcı dostu kalır:** net hiyerarşi, tanıdık gezinme, büyük dokunma alanları. Soğuk, cam gibi, steril teknoloji estetiğinden uzak.
- **Kitap kapakları içeriğin kahramanı;** arayüz onları öne çıkarır, gölgede bırakmaz.
- **İlham:** Fable (kitap kulübü özellikleri hariç).

### Motifler ve dokular
- **Göksel motifler:** ince çizgili yıldız, ay ve takımyıldız süsleri. Bölüm ayraçlarında, boş durumlarda, başlık yanlarında küçük ölçekte.
- **Eski kitap illüstrasyonları havası:** ince çerçeve çizgileri, köşe süsleri, gravür hissi. Fotoğraf gibi ağır görseller değil.
- **Zarif altın detaylar:** ince çizgiler, ayraçlar, ikon vurguları (eskitilmiş altın).
- **Hafif doku:** parşömen/kâğıt dokusu çok düşük opaklıkta (fark edilir ama dikkat çekmez). Okunabilirliği asla düşürmez.
- **Animasyon:** açılış ekranındaki kaydırmaya bağlı "gece kütüphanesinden sabaha" sahnesi, Library hero'sundaki gökyüzü videosu ve küçük hover geçişleri (≤200ms). `prefers-reduced-motion` açıksa video durur, açılış sahnesi alt alta dört sabit kare olarak gösterilir.

## Renk paleti
Değerler `frontend/src/index.css` içindeki `@theme` bloğunda. Bileşenler tema adlarını kullanır.

| Rol | Tema adı | Değer |
|---|---|---|
| Ana arka plan (krem/parşömen) | `background` | `#F5EBDD` |
| Kart ve yüzey | `surface` | `#FFFAF2` |
| Başlıklar (koyu espresso) | `foreground` | `#39291F` |
| Metinler | `muted` | `#715D4B` |
| Butonlar (eskitilmiş altın) | `primary` | `#A8793F` |
| Buton hover | `primary-hover` | `#8C6337` |
| Dekoratif detaylar (tarçın) | `accent` | `#A96F48` |
| Gece petrol mavisi (özel) | `night` | `#173B43` |
| Okyanus tonu (özel) | `ocean` | `#245B61` |
| Kenarlık (onaylanacak) | `border` | `#E4D8C4` |
| Raf çizgisi | `shelf` | `#C9A27A` |
| Deri cilt renkleri: tür işaretleri, kapak yer tutucusu | `spine-1…5` | `#7A2E2E` bordo, `#2F4A3A` yeşil, `#24344D` lacivert, `#7E5F24` hardal, `#5A3A24` kahve |
| Tanıtım ekranının gece zemini | `night-deep` | `#0B1F24` |
| Petrol zemin üstündeki metin (açık → soluk) | `on-night`, `on-night-soft`, `on-night-muted` | `#D9E4E2`, `#C8D6D4`, `#9FB4B1` |
| Koyu zemin üstündeki krem metin, kitap iç kapağı | `parchment` | `#E8DCC8` |
| Açık kitap sayfası | `paper` | `#FBF4E6` |
| "NEW" etiketi, cilt çizgileri | `gold-light` | `#E8C48C` |
| Fener ışığı / sabah güneşi (yalnızca opaklıkla) | `glow`, `sun` | `#FFC478`, `#FFD696` |
| Tanıtım koridoru geçişleri | `corridor-1…5`, `wall-1…3` | mockup'taki petrol tonları |

**Kullanım kuralları**
- Petrol (`night`) ve okyanus (`ocean`) **ana palet değildir:** yalnızca özel bölümler (açılış ekranı, öne çıkan bant), arka plan parçaları ve küçük dekoratif detaylarda.
- Tarçın (`accent`) yalnızca dekor içindir (ayraç, ikon, süs); uzun metin rengi olarak kullanılmaz.
- **Kontrast notu:** altın `#A8793F` üzerindeki açık renk yazı ≈3.8:1 kontrast verir. Bu, büyük yazı (≥18.5px kalın veya ≥24px) için yeterli (AA 3:1), normal boyutlu yazı için değil (4.5:1). Bu yüzden altın butonlarda yazı **18px ve kalın** olur; küçük butonlarda zemin olarak hover tonu `#8C6337` (≈5.3:1) kullanılır.

## Tipografi
- **Başlıklar: Fraunces** (karakterli, vintage, edebi). Renk `foreground`.
- **Açıklama ve arayüz metinleri: Source Sans 3** (okunaklı). Renk `muted`.
- `@fontsource-variable` paketleriyle kendi sunucumuzdan yüklenir.

## Biçim
- **Köşe:** kapak 4px (gerçek kitap gibi), kategori kutusu 6–8px, kart 12px, arama ve butonlar hap (tam yuvarlak).
- **Gölge:** kahve tonlu, yumuşak; parlak/renkli gölge yok.
- **Boşluk:** cömert. Bölümler arası ~48px.

## Kod tarafında tasarım kuralları
- **Tema tek yerde:** renkler, fontlar `index.css` içindeki Tailwind tema bloğunda. Bileşenlerde sabit renk kodu (`#a1b2c3`, `bg-[#...]`) kullanma; tema adlarıyla çağır.
- **Bileşenler tutarlı:** aynı iş için aynı bileşen (tek Button, tek Input, tek Modal).
- **Responsive:** masaüstü ve mobilde kullanılabilir. Kategori kutucukları yatay satırdır; taşarsa yatay kaydırılır.
- **Erişilebilirlik (asgari):** metin kontrastı 4.5:1 (büyük yazı 3:1), klavye odak halkası, kapaklarda `alt`, butonlarda anlaşılır etiket, `prefers-reduced-motion` desteği.
- **Üç durum her yerde:** yükleniyor, boş, hata.

## Sayfalar
1. **Açılış (`/`), "Night to morning" (onaylı mockup, 2026-12-22):** herkese gösterilir. Sahne 700vh boyunca sabit kalır, kaydırdıkça ilerler: dairesel gece koridorunda yürüyüş ve dev başlık *"The Night Library"* → raftaki kitap sırtları kayar, "01 — Discover" paneli ve kendiliğinden yazılan arama → kahraman kitap öne döner ve açılır ("02 — Look closer") → kitap Wants To Read'e, sonra Read'e uçar ("03 — Build your shelves") ve zemin geceden sabaha (`night-deep` → `background`) döner. Ardından "Good morning, reader" bölümü (**Explore the Library**, **Create account** / girişliyse **Open My Library**) ve footer.
2. **Üst menü:** ay logosu + Tale, Library, My Books, My Library; sağda **Log in** ve hap biçimli **Create account** (girişliyse kullanıcı menüsü). Açılışta şeffaf (`overlay`), sabaha geçince koyu yazıya döner (`tone="dark"`); diğer sayfalarda krem zemin + ince kenarlık. Keşif sayfalarında geniş ekranda üst menü yerine kenar çubuğu kullanılır.
3. **Library (`/library`, onaylı mockup):** solda petrol kenar çubuğu (logo, hızlı arama, Discover: Library / New Releases / Top 10, Genres, My Shelves: My Library "NEW" + kullanıcının listeleri ve kitap sayıları). Sağda üstte My Books + kullanıcı menüsü; gökyüzü videolu, petrol karartmalı hero ("Find your next story" + arama); raf satırları: **For you** (girişliyse, son kaydedilen kitabın yazarından), **Top 10** (büyük çerçeveli sıra numaraları), **New Releases**, dört tür rafı. Satırlar yatay kayar, oklar üzerine gelince belirir. Arama, kategori ve kitap detayı da aynı kenar çubuklu düzeni kullanır. Dar ekranda kenar çubuğu gizlenir, üst menü gelir.
   - **My Library rafları (`/my-library`, mockup 3c):** sağ üstte **My shelves** düğmesi (bekleyen kitap sayısıyla) sağda bir panel açar: yıl seçici, o yılın raftaki kitap sayısı, **Waiting to be shelved** listesi ve **Place on shelf**. Kitap kameradan görünen ilk boş raf yerine konur (`slotOrder.ts`), birkaç saniye altın rengi parlar ve üstte bildirim çıkar. Raftaki kitaplar `spine-1..5` renginde 3D sırtlar; üstüne gelince başlık, tıklayınca altta kart (View details, Remove from shelf). Esc önce kartı, sonra paneli kapatır.
4. **Footer (her sayfada):** petrol zemin, üstte altın çizgi; logo ve slogan, Explore / Your shelves / Account bağlantıları, "Book data from Google Books".
5. **Arama sonuçları / Kategori sayfası:** kitap kartı ızgarası, "Load more".
6. **Kitap detay:** kapak, ad, yazar(lar), açıklama, kategori, sayfa sayısı, yayın tarihi, "Add to list" butonu.
7. **Login / Sign Up:** klasik formlar, ikisi arasında geçiş bağlantısı (ayrı sayfa).
8. **My Books:** liste kutucukları; "Wants to Read", "Read" ve "Create" kutusu.
9. **Liste detay:** listedeki kitaplar, kitabı çıkarma; kendi listelerinde yeniden adlandırma ve silme.

## Bileşen envanteri
Temel: Button, Input, Modal, Toast, Spinner, EmptyState, ErrorMessage.
Alana özel: BrandMark (ay + Tale), Navbar (`default` / `overlay`, `tone`), Footer, SearchBar (`onDark`), BookCard, BookCover (kapak + bez cilt yer tutucusu), ListTile, CreateListTile, AddToListModal. Library: LibraryLayout, LibrarySidebar, LibraryHero, ShelfRow (düz / `ranked`). Açılış: IntroStage + introFrame (kaydırma ilerlemesinden sahne hesabı).

## Etkileşimler
- **Listeye ekle:** kitap detayından açılır; giriş yoksa Login'e götürür, girişten sonra geri döner. Liste seçilince ekler ve bildirim gösterir; kitap zaten listedeyse hata mesajını gösterir.
- **Arama:** en az 2 karakter; sonuç yoksa boş durum.
- **Sayfalama:** "Load more" butonu (`hasMore` true ise).
- **Create list:** ad girilir; aynı isim varsa hata gösterilir.
- **Hover:** kapak 2px yukarı kalkar, gölge biraz koyulaşır (150ms).

## Henüz açık olanlar
- İkon seti (öneri: Lucide). Logo: ince çizgili ay + "Tale" (onaylı mockup)
- Kenarlık rengi `#E4D8C4` onayı
- Göksel süs SVG'lerinin ve kâğıt dokusunun kendisi
- Book detail, Login, My Books ekranlarının görsel tasarımı

## Tasarımdan koda süreç
1. Sayfanın tasarımı (görsel veya tarif) belirlenir.
2. Bileşen listesi ve düzen özetlenip onaylanır.
3. Adım adım kodlanır.
