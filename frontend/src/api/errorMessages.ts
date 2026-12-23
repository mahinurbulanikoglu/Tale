// Anahtarlar sondaki nokta olmadan yazılır (backend bazen noktalı, bazen noktasız döndürüyor).

const TRANSLATIONS: Record<string, string> = {
  'Arama metni en az 2 karakter olmalı': 'Search text must be at least 2 characters.',
  'Geçersiz kategori': "This category doesn't exist.",
  'Kitap bulunamadı': "We couldn't find this book.",
  'Kitap servisine ulaşılamıyor': 'Our book source is resting right now. Please try again in a moment.',
  'Kitap servisine şu anda ulaşılamıyor. Lütfen daha sonra tekrar dene':
    'Our book source is resting right now. Please try again in a moment.',

  'E posta veya şifre hatalı': 'Email or password is incorrect.',

  'Liste adı boş olamaz': "List name can't be empty.",
  'Bu isimde bir listen zaten var': 'You already have a list with this name.',
  'Varsayılan listelerin ismi değiştirilemez': "Default lists can't be renamed.",
  'Varsayılan listeler silinemez': "Default lists can't be deleted.",
  'Liste bulunamadı': "We couldn't find this list.",
  'Bu kitap zaten listede': 'This book is already in this list.',
  'Kitap bu listede değil': "This book isn't in this list.",

  'Geçersiz yıl': "This year isn't available.",
  'Geçersiz raf yeri': "This shelf spot doesn't exist.",
  'Yalnızca Read listesindeki kitaplar rafa konabilir': 'Only books in your Read list can go on the shelf.',
  'Bu kitap zaten rafta': 'This book is already on the shelf.',
  'Bu raf yeri dolu': 'That shelf spot was just taken. Please try again.',
  'Raf kaydı bulunamadı': "We couldn't find this book on your shelf.",

  'Beklenmeyen bir hata oluştu. Lütfen daha sonra tekrar dene': 'Something went wrong. Please try again.',
}

export function translateError(message: string): string {
  const key = message.trim().replace(/\.$/, '')
  return TRANSLATIONS[key] ?? message
}
