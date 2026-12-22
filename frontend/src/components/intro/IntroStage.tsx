import type { CSSProperties } from 'react'
import Navbar from '../Navbar'
import { fade, STARS, type IntroFrame } from './introFrame'

const FACE: CSSProperties = { position: 'absolute', backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }
const PRESERVE: CSSProperties = { transformStyle: 'preserve-3d' }
const GOLD_RULE = { borderColor: fade('gold-light', 0.6) }

const CORRIDOR_BG =
  'linear-gradient(180deg, var(--color-corridor-1) 0%, var(--color-corridor-2) 38%, var(--color-corridor-3) 45%, var(--color-corridor-4) 72%, var(--color-corridor-5) 100%)'
const WALL_BG =
  'linear-gradient(180deg, var(--color-wall-1) 0%, var(--color-night) 22%, var(--color-wall-2) 60%, var(--color-wall-3) 86%, var(--color-night-deep) 100%)'
const LANTERN_GLOW = `radial-gradient(ellipse 50% 58% at 50% 40%, ${fade('glow', 0.62)} 0%, ${fade('glow', 0.22)} 45%, ${fade('glow', 0)} 78%)`
const SUN_GLOW = `radial-gradient(closest-side, ${fade('sun', 0.75)}, ${fade('sun', 0)})`

type IntroStageProps = {
  frame: IntroFrame
  showHeader?: boolean
  showHero?: boolean
}

function IntroStage({ frame: f, showHeader = true, showHero = true }: IntroStageProps) {
  const shown = (v: number): CSSProperties => ({ opacity: v, visibility: v > 0 ? 'visible' : 'hidden' })

  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: f.bg, color: f.ink }}>
      <div aria-hidden="true" className="absolute inset-0" style={{ opacity: f.starsO }}>
        {STARS.map((st, i) => (
          <span
            key={i}
            className="absolute rounded-full bg-surface"
            style={{ left: st.x, top: st.y, width: st.s, height: st.s, opacity: st.o }}
          />
        ))}
      </div>
      <div
        aria-hidden="true"
        className="absolute left-1/2 -ml-[70vw] h-[110vh] w-[140vw] rounded-full"
        style={{ bottom: '-60vh', background: SUN_GLOW, opacity: f.sunO }}
      />

      {/* Koridor yürüyüşü */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{ ...shown(f.corridorO), perspective: 850, perspectiveOrigin: '50% 45%', background: CORRIDOR_BG }}
      >
        <div className="absolute top-[45%] left-1/2 size-0" style={PRESERVE}>
          {f.walls.map((w, i) => (
            <div
              key={i}
              className="absolute h-155"
              style={{
                width: w.width,
                marginLeft: -w.width / 2,
                marginTop: -310,
                background: WALL_BG,
                transform: w.t,
                opacity: w.o,
                visibility: w.visible ? 'visible' : 'hidden',
              }}
            />
          ))}
          {f.wallBooks.map((b, i) => (
            <div
              key={i}
              className="absolute -mt-26.25 -ml-18.25 h-52.75 w-36.5"
              style={{ transform: b.t, opacity: b.o, visibility: b.visible ? 'visible' : 'hidden' }}
            >
              <div
                className="absolute -top-37.5 -left-15.5 h-82.5 w-67.5 mask-b-from-42% mask-b-to-82%"
                style={{ background: LANTERN_GLOW }}
              />
              <div className="absolute inset-0 bg-primary p-2 shadow-wall-book">
                <div
                  className="flex h-full flex-col justify-between px-2.75 py-3.5"
                  style={{ background: b.color }}
                >
                  <div className="h-1 border-y" style={GOLD_RULE} />
                  <div className="font-serif text-[15px] leading-tight font-semibold text-surface">{b.title}</div>
                  <div className="text-[9px] tracking-[1.2px] text-surface/75 uppercase">{b.author}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Liste kartları: kitap önce Wants To Read'e, sonra Read'e uçar */}
      {f.lists.map((l) => (
        <div
          key={l.name}
          aria-hidden="true"
          className="absolute left-[calc(50%-20px)] h-47.5 w-130 rounded-[14px] border px-6 py-4.5"
          style={{ ...shown(f.listsO), top: l.top, background: f.cardBg, borderColor: f.cardLine }}
        >
          <div className="flex items-baseline justify-between">
            <div className="font-serif text-xl font-semibold">{l.name}</div>
            <div className="text-[13px]" style={{ color: f.muted }}>
              {l.count}
            </div>
          </div>
          <div className="absolute top-15.5 left-6 flex gap-3.5">
            {l.covers.map((c, i) => (
              <div
                key={i}
                className="h-22.5 w-15 rounded-[2px_3px_3px_2px] shadow-mini-cover"
                style={{ background: `var(--color-${c})` }}
              />
            ))}
            <div className="h-22.5 w-15 rounded-[3px] border-[1.5px] border-dashed" style={{ borderColor: f.cardLine }} />
          </div>
          <div className="absolute top-39 right-4 left-4 h-1.5 rounded-xs bg-shelf" />
        </div>
      ))}

      {/* Raf: kitap sırtları, kahraman kitap öne döner ve açılır */}
      <div aria-hidden="true" className="absolute inset-0" style={{ ...shown(f.shelfO), perspective: 2200 }}>
        <div className="absolute top-1/2 left-[calc(50%+240px)] size-0" style={PRESERVE}>
          {f.tapes.map((t) => (
            <div key={t.title} className="absolute size-0" style={{ ...PRESERVE, transform: t.transform, opacity: t.opacity }}>
              <div
                className="-top-37.5 -left-6.25 flex h-75 w-12.5 flex-col items-center gap-2.5 rounded-[2px] pt-3.5 pb-3 shadow-spine"
                style={{ ...FACE, transform: 'translateZ(100px)', background: t.color }}
              >
                <div className="h-0.75 w-8.5 border-y" style={{ borderColor: fade('gold-light', 0.7) }} />
                <div className="flex-1 overflow-hidden font-serif text-[15px] font-semibold tracking-[.5px] whitespace-nowrap text-surface [writing-mode:vertical-rl]">
                  {t.title}
                </div>
                <div className="text-[7px] tracking-[1px] text-surface/75">{t.short}</div>
                <div className="absolute inset-0 rounded-[2px] bg-black" style={{ opacity: t.spineShade }} />
              </div>

              <div
                className="absolute -top-37.5 -left-25 h-75 w-50"
                style={{ ...PRESERVE, transform: 'rotateY(90deg) translateZ(25px)' }}
              >
                <div
                  className="inset-0 rounded-[2px] bg-paper px-4.5 py-5.5 text-foreground shadow-tome"
                  style={{ ...FACE, transform: 'translateZ(-2px)' }}
                >
                  {t.hero && <OpenPage />}
                </div>
                <div className="absolute inset-0 origin-left" style={{ ...PRESERVE, transform: t.hinge }}>
                  <div
                    className="inset-0 flex flex-col justify-between rounded-[2px_4px_4px_2px] px-4 py-5.5 shadow-cover"
                    style={{ ...FACE, background: t.color }}
                  >
                    <div className="h-1.25 border-y" style={{ borderColor: fade('gold-light', 0.65) }} />
                    <div className="font-serif text-2xl leading-[1.1] font-semibold text-surface">{t.title}</div>
                    <div className="text-[9px] tracking-[1.4px] text-surface/80 uppercase">{t.author}</div>
                    <div className="absolute inset-0 rounded-[2px] bg-black" style={{ opacity: t.coverShade }} />
                  </div>
                  <div
                    className="inset-0 rounded-[4px_2px_2px_4px] bg-parchment shadow-page-back"
                    style={{ ...FACE, transform: 'rotateY(180deg)' }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
        <div
          className="absolute top-[calc(50%+196px)] left-[calc(50%+240px)] -translate-x-1/2 text-center whitespace-nowrap"
          style={{ opacity: f.captionO }}
        >
          <div className="font-serif text-2xl">{f.activeTitle}</div>
          <div className="mt-1 text-xs font-bold tracking-[1.6px]" style={{ color: f.accent }}>
            {f.activeAuthor}
          </div>
        </div>
      </div>

      {showHeader && <Navbar variant="overlay" tone={f.m > 0.5 ? 'dark' : 'light'} />}

      {showHero && (
        <>
          <div
            className="pointer-events-none absolute right-8 bottom-10 left-8"
            style={{ opacity: f.heroO, transform: f.heroT }}
          >
            <p className="ml-1 text-xs font-bold tracking-[2px] text-shelf">YOU ARE WALKING THROUGH</p>
            <h1 className="mt-1 text-6xl leading-[1.12] font-semibold tracking-[-2px] text-surface md:text-8xl lg:text-[112px]">
              The Night Library
            </h1>
            <p className="ml-1 font-serif text-[22px] text-parchment italic">Every shelf holds a story waiting for you.</p>
          </div>
          <div
            aria-hidden="true"
            className="absolute right-9 bottom-11 hidden flex-col items-center gap-2.5 text-[11px] font-bold tracking-[2px] text-on-night md:flex"
            style={{ opacity: f.heroO }}
          >
            SCROLL TO EXPLORE
            <span className="h-12 w-px bg-linear-to-b from-on-night to-transparent" />
          </div>
        </>
      )}

      {f.panels.map((pn) => (
        <section
          key={pn.kicker}
          aria-hidden={!pn.visible}
          className="absolute top-1/2 left-[8vw] w-100 max-w-[calc(100vw-16vw)]"
          style={{ transform: pn.t, opacity: pn.o, visibility: pn.visible ? 'visible' : 'hidden' }}
        >
          <p className="text-xs font-bold tracking-[2px]" style={{ color: f.accent }}>
            {pn.kicker}
          </p>
          <h2 className="mt-3 text-5xl leading-[1.05] font-semibold" style={{ color: f.ink }}>
            {pn.title}
          </h2>
          <p className="mt-4 text-lg leading-relaxed" style={{ color: f.muted }}>
            {pn.body}
          </p>
          {pn.search && (
            <div
              aria-hidden="true"
              className="mt-6 flex items-center gap-2.5 rounded-full bg-surface py-1.5 pr-1.5 pl-4.5 text-foreground shadow-search"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="text-muted">
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-3.5-3.5" />
              </svg>
              <span className="flex-1 text-base">
                {f.typed}
                <span className="ml-px inline-block h-4.5 w-px -translate-y-px bg-foreground align-middle" />
              </span>
              <span className="rounded-full bg-primary px-4.5 py-2.25 text-sm font-bold text-surface">Search</span>
            </div>
          )}
        </section>
      ))}

      <div
        aria-hidden="true"
        className="absolute top-1/2 right-7 flex -translate-y-1/2 flex-col gap-2.5"
        style={{ opacity: f.dotsO }}
      >
        {f.dots.map((d, i) => (
          <span key={i} className="w-1.5 rounded-[3px]" style={{ height: d.h, background: d.c }} />
        ))}
      </div>
    </div>
  )
}

function OpenPage() {
  return (
    <>
      <div className="text-[7px] font-bold tracking-[1.4px] text-primary">FANTASY</div>
      <div className="mt-1.5 font-serif text-[19px] leading-[1.05] font-semibold">The Hobbit</div>
      <div className="mt-1 text-[9px] text-muted">J. R. R. Tolkien</div>
      <div className="mt-2 text-[8px] tracking-[.6px] text-muted">310 PAGES · 1937</div>
      <p className="mt-2.5 text-[9.5px] leading-[1.45] text-muted">
        Bilbo Baggins likes a quiet life, until a wizard and thirteen dwarves turn up at his door with an adventure.
      </p>
      <div className="mt-3.5 inline-flex items-center gap-1 rounded-full bg-primary px-2.75 py-1.5 text-[9px] font-bold text-surface">
        + Add to list
      </div>
    </>
  )
}

export default IntroStage
