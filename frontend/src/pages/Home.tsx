import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import Navbar from '../components/Navbar'

// public/ klasöründeki dosyalar sitenin kökünden olduğu gibi sunulur.
const SKY_VIDEO_URL = '/videos/library-sky.mp4'

function Home() {
  // useRef: React'in çizdiği <video> öğesine doğrudan erişmek için bir "tutamaç".
  const videoRef = useRef<HTMLVideoElement>(null)

  // useEffect: bileşen ekrana geldikten sonra çalışır. Burada kullanıcının
  // "hareketi azalt" ayarını dinleyip videoyu durdurur ya da oynatırız.
  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

    function applyMotionPreference() {
      const video = videoRef.current
      if (!video) return
      if (reduceMotion.matches) {
        video.pause()
      } else {
        // Tarayıcı otomatik oynatmayı engellerse sessizce vazgeç.
        video.play().catch(() => {})
      }
    }

    applyMotionPreference()
    reduceMotion.addEventListener('change', applyMotionPreference)
    // Bileşen ekrandan kalkınca dinlemeyi bırak (temizlik).
    return () => reduceMotion.removeEventListener('change', applyMotionPreference)
  }, [])

  return (
    <div className="relative h-dvh min-h-140 overflow-hidden bg-night">
      {/* Arka plan videosu: sessiz, döngüde, dekoratif (ekran okuyucudan gizli). */}
      <video
        ref={videoRef}
        src={SKY_VIDEO_URL}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover object-top"
      />

      {/* Yazıların okunması için üstte ve altta petrol tonlu hafif karartma. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-linear-to-t from-night/90 via-night/35 via-40% to-transparent to-65%"
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-32 bg-linear-to-b from-night/60 to-transparent"
      />

      <Navbar variant="overlay" />

      <main className="absolute inset-x-0 bottom-0 flex flex-col items-center px-6 pb-16 text-center md:pb-24">
        {/* İnce altın ayraç ve ortada küçük bir yıldız. */}
        <div aria-hidden="true" className="mb-5 flex items-center gap-3 text-primary">
          <span className="h-px w-12 bg-current" />
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2l1.8 8.2L22 12l-8.2 1.8L12 22l-1.8-8.2L2 12l8.2-1.8z" />
          </svg>
          <span className="h-px w-12 bg-current" />
        </div>

        <h1 className="text-7xl leading-none font-semibold text-surface drop-shadow-lg md:text-8xl lg:text-9xl">
          Tale
        </h1>
        <p className="mt-4 mb-8 max-w-md text-lg text-surface/85 drop-shadow md:text-xl">
          Every shelf holds a story waiting for you.
        </p>

        <Link
          to="/library"
          className="inline-flex h-13 items-center gap-2 rounded-full bg-primary px-8 text-lg font-bold text-primary-foreground shadow-lg transition-colors hover:bg-primary-hover"
        >
          Explore the Library
          <svg
            aria-hidden="true"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </Link>
      </main>
    </div>
  )
}

export default Home
