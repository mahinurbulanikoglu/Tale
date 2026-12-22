import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth/useAuth'
import Footer from '../components/Footer'
import { computeIntroFrame, STILL_FRAMES } from '../components/intro/introFrame'
import IntroStage from '../components/intro/IntroStage'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion'

// Sahne 700vh boyunca sabit kalır; kaydırılan 600vh, 0..1 ilerlemeye çevrilir.
function ScrollIntro() {
  const trackRef = useRef<HTMLDivElement>(null)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    let raf = 0
    function update() {
      raf = 0
      const track = trackRef.current
      if (!track) return
      const scrollable = track.offsetHeight - window.innerHeight
      const next = Math.min(1, Math.max(0, -track.getBoundingClientRect().top / scrollable))
      setProgress((prev) => (Math.abs(prev - next) > 0.0005 ? next : prev))
    }
    function schedule() {
      if (!raf) raf = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [])

  const frame = useMemo(() => computeIntroFrame(progress), [progress])

  return (
    <div ref={trackRef} className="relative h-[700vh]">
      <div className="sticky top-0 h-screen min-h-160 overflow-hidden">
        <IntroStage frame={frame} />
      </div>
    </div>
  )
}

// Hareket azaltma açıksa aynı hikâye, alt alta dört sabit kare olarak.
function StillIntro() {
  return (
    <>
      {STILL_FRAMES.map((p, i) => (
        <div key={p} className="relative h-screen min-h-160 overflow-hidden">
          <IntroStage frame={computeIntroFrame(p, true)} showHeader={i === 0} showHero={i === 0} />
        </div>
      ))}
    </>
  )
}

function Home() {
  const reduceMotion = usePrefersReducedMotion()
  const { user } = useAuth()

  return (
    <div className="bg-night-deep">
      {reduceMotion ? <StillIntro /> : <ScrollIntro />}

      <section className="bg-background px-[8vw] pt-30 pb-35 text-center">
        <p className="text-xs font-bold tracking-[2px] text-primary">GOOD MORNING, READER</p>
        <h2 className="mx-auto mt-4 max-w-205 text-4xl leading-[1.08] font-semibold md:text-[56px]">
          Every shelf holds a story waiting for you.
        </h2>
        <p className="mx-auto mt-4.5 max-w-140 text-[19px] leading-relaxed">
          Search, collect and keep track of the books you love, all in one quiet place.
        </p>
        <div className="mt-9 flex flex-wrap justify-center gap-3.5">
          <Link
            to="/library"
            className="rounded-full bg-primary px-7.5 py-3.5 text-lg font-bold text-primary-foreground transition-colors hover:bg-primary-hover"
          >
            Explore the Library
          </Link>
          <Link
            to={user ? '/my-library' : '/register'}
            className="rounded-full border-[1.5px] border-primary px-7 py-3.25 text-lg font-bold text-primary-hover transition-colors hover:bg-primary/10"
          >
            {user ? 'Open My Library' : 'Create account'}
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  )
}

export default Home
