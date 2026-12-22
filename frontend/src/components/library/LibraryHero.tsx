import { useEffect, useRef } from 'react'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'
import SearchBar from '../SearchBar'

const SKY_VIDEO_URL = '/videos/library-sky.mp4'

function LibraryHero() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const reduceMotion = usePrefersReducedMotion()

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    if (reduceMotion) video.pause()
    else video.play().catch(() => {})
  }, [reduceMotion])

  return (
    <section className="relative mt-3 flex min-h-90 items-end overflow-hidden rounded-[20px] bg-night shadow-hero">
      <video
        ref={videoRef}
        src={SKY_VIDEO_URL}
        autoPlay={!reduceMotion}
        muted
        loop
        playsInline
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div aria-hidden="true" className="absolute inset-0 bg-linear-to-r from-night/90 via-night/55 via-55% to-night/15" />
      <div className="relative w-full max-w-190 px-6 pt-14 pb-12 md:px-12">
        <p className="text-xs font-bold tracking-[1.8px] text-shelf">THE LIBRARY</p>
        <h1 className="mt-2.5 text-4xl leading-[1.08] font-semibold text-surface md:text-[52px]">Find your next story</h1>
        <p className="mt-3 mb-6.5 text-lg text-parchment">Search by title or author, or wander the shelves below.</p>
        <SearchBar onDark className="w-full" />
      </div>
    </section>
  )
}

export default LibraryHero
