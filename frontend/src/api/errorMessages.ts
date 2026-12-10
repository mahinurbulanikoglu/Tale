// Backend bazı hata mesajlarını Türkçe döndürüyor; arayüz İngilizce.
// Bilinen mesajları İngilizce karşılıklarıyla değiştiririz, bilinmeyenler olduğu gibi kalır.
// Kaynak: Infrastructure/.../Services altındaki Result.Fail / NotFound / Unavailable mesajları.
// Anahtarlar sondaki nokta olmadan yazılır (backend bazen noktalı, bazen noktasız döndürüyor).

const TRANSLATIONS: Record<string, string> = {
  // Library
  'Arama metni en az 2 karakter olmalı': 'Search text must be at least 2 characters.',
  'Geçersiz kategori': "This category doesn't exist.",
  'Kitap bulunamadı': "We couldn't find this book.",
  'Kitap servisine ulaşılamıyor': 'Our book source is resting right now. Please try again in a moment.',
  'Kitap servisine şu anda ulaşılamıyor. Lütfen daha sonra tekrar dene':
    'Our book source is resting right now. Please try again in a moment.',

  // Auth
  'E posta veya şifre hatalı': 'Email or password is incorrect.',

  // Lists
  'Liste adı boş olamaz': "List name can't be empty.",
  'Bu isimde bir listen zaten var': 'You already have a list with this name.',
  'Varsayılan listelerin ismi değiştirilemez': "Default lists can't be renamed.",
  'Varsayılan listeler silinemez': "Default lists can't be deleted.",
  'Liste bulunamadı': "We couldn't find this list.",
  'Bu kitap zaten listede': 'This book is already in this list.',
  'Kitap bu listede değil': "This book isn't in this list.",

  // Genel (GlobalExceptionHandler)
  'Beklenmeyen bir hata oluştu. Lütfen daha sonra tekrar dene': 'Something went wrong. Please try again.',
}

/** Bilinen Türkçe mesajı İngilizceye çevirir; bilinmiyorsa aynen döner. */
export function translateError(message: string): string {
  const key = message.trim().replace(/\.$/, '')
  return TRANSLATIONS[key] ?? message
}
