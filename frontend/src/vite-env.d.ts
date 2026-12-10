/// <reference types="vite/client" />

// .env dosyalarındaki VITE_ ile başlayan değişkenlerin tipleri.
// Böylece import.meta.env.VITE_API_BASE_URL yazınca editör tamamlar ve tip denetler.
interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
