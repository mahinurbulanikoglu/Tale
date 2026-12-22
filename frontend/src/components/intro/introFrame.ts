// Tanıtım ekranı: kaydırma ilerlemesi p (0..1) verilince sahnedeki her öğenin durumunu hesaplar.
// Değerler px cinsinden, onaylanan mockup'taki (1440×900) sahneyle aynı.

const TAU = Math.PI * 2
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a), 0, 1)
const smooth = (x: number) => x * x * (3 - 2 * x)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

const mixVar = (a: string, b: string, t: number) =>
  `color-mix(in srgb, var(--color-${a}), var(--color-${b}) ${(t * 100).toFixed(1)}%)`
export const fade = (name: string, alpha: number) =>
  `color-mix(in srgb, var(--color-${name}) ${(alpha * 100).toFixed(1)}%, transparent)`

const BOOK_COLORS = ['spine-1', 'spine-2', 'spine-3', 'spine-4', 'spine-5', 'ocean'].map((c) => `var(--color-${c})`)

// Koridor: iç içe iki dairesel duvar, kamera aralarında yürür.
const R = 1800
const RIN = 1220
const PY = 205
const CAM_Y = 185
const P = 850
const D = 0.14

type Book = { title: string; author: string; color: string }

const toBooks = (list: string[], shift: number): Book[] =>
  list.map((s, i) => {
    const [title, author] = s.split('|')
    return { title, author, color: BOOK_COLORS[(i + shift) % BOOK_COLORS.length] }
  })

const WALL_BOOKS = toBooks(
  [
    'The Night Circus|Erin Morgenstern',
    'Jane Eyre|Charlotte Brontë',
    'The Hobbit|J. R. R. Tolkien',
    'Rebecca|Daphne du Maurier',
    'The Midnight Library|Matt Haig',
    'Frankenstein|Mary Shelley',
    'Little Women|Louisa May Alcott',
    'Dune|Frank Herbert',
    'Wuthering Heights|Emily Brontë',
  ],
  0,
)

type Ring = { a: number; radius: number; inward: boolean }
type WallSeg = Ring & { a0: number; a1: number; w: number }

const segs = (radius: number, n: number, inward: boolean): WallSeg[] =>
  Array.from({ length: n }, (_, i) => {
    const a = ((i + 0.5) * TAU) / n
    const half = TAU / n / 2
    return { a, a0: a - half, a1: a + half, radius, inward, w: (TAU * radius) / n + 6 }
  })

const WALLS = segs(R, 52, true).concat(segs(RIN, 40, false))
const SLOTS: (Ring & { book: number })[] = Array.from({ length: 36 }, (_, s) => ({
  a: (s * TAU) / 36,
  radius: R - 4,
  inward: true,
  book: s % 9,
})).concat(
  Array.from({ length: 24 }, (_, k) => ({ a: ((k + 0.5) * TAU) / 24, radius: RIN + 4, inward: false, book: (k + 4) % 9 })),
)

type Basis = { px: number; pz: number; v: [number, number]; rg: [number, number] }

function basis(th: number, r: number, yaw: number): Basis {
  const f = [Math.sin(th), -Math.cos(th)]
  const n = [Math.cos(th), Math.sin(th)]
  const c = Math.cos(yaw)
  const s = Math.sin(yaw)
  return {
    px: r * n[0],
    pz: r * n[1],
    v: [c * f[0] + s * n[0], c * f[1] + s * n[1]],
    rg: [c * n[0] - s * f[0], c * n[1] - s * f[1]],
  }
}

function toCam(B: Basis, wx: number, wz: number) {
  const rx = wx - B.px
  const rz = wz - B.pz
  return { x: rx * B.rg[0] + rz * B.rg[1], d: rx * B.v[0] + rz * B.v[1] }
}

function place(B: Basis, it: Ring, y: number) {
  const p = toCam(B, it.radius * Math.cos(it.a), it.radius * Math.sin(it.a))
  const sg = it.inward ? -1 : 1
  const N = [sg * Math.cos(it.a), sg * Math.sin(it.a)]
  const nx = N[0] * B.rg[0] + N[1] * B.rg[1]
  const nd = N[0] * B.v[0] + N[1] * B.v[1]
  const t = `translate3d(${p.x.toFixed(1)}px, ${y}px, ${(P - p.d).toFixed(1)}px) rotateY(${Math.atan2(nx, -nd).toFixed(4)}rad)`
  return { p, nd, t }
}

const fog = (d: number, min: number) => Math.max(min, Math.min(1, 1 - (d - 500) / 3200))

// Raf: kitaplar sırtları görünür dizilir, kahraman kitap öne döner ve açılır.
const SHELF = toBooks(
  [
    'Jane Eyre|Charlotte Brontë',
    'Dracula|Bram Stoker',
    'Emma|Jane Austen',
    'Middlemarch|George Eliot',
    'Little Women|Louisa May Alcott',
    'Persuasion|Jane Austen',
    'Walden|Henry David Thoreau',
    'The Hobbit|J. R. R. Tolkien',
    'Dune|Frank Herbert',
    'Beloved|Toni Morrison',
    'Rebecca|Daphne du Maurier',
    'Ulysses|James Joyce',
    'Frankenstein|Mary Shelley',
  ],
  2,
).map((b) => ({ ...b, short: b.author.split(' ').pop()!.toUpperCase() }))

const H = 300
const WS = 50
const DEP = 200
const GAP = 9
const HERO = 7
const Bf = (r: number) => (Math.abs(r) < 1 ? (r + Math.sin(Math.PI * r) / Math.PI) / 2 : Math.sign(r) * 0.5)
const F = (r: number) => r * (WS + GAP) + (DEP - WS + 1.6 * GAP) * Bf(r)

const WTR_Y = -110
const READ_Y = 130
const slotX = (k: number) => -260 + 24 + k * 74 + 30
const slotY = (cy: number) => cy - 95 + 62 + 45

export const STARS = Array.from({ length: 70 }, (_, i) => {
  const r = (n: number) => {
    const x = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453
    return x - Math.floor(x)
  }
  const s = r(3) > 0.85 ? 2.5 : 1.5
  return { x: `${(r(1) * 100).toFixed(2)}%`, y: `${(r(2) * 55).toFixed(2)}%`, s: `${s}px`, o: 0.35 + r(4) * 0.6 }
})

const PANELS = [
  {
    kicker: '01 — DISCOVER',
    title: 'Find your next story',
    body: 'Search the whole Google Books catalogue by title or author, or wander shelves by genre.',
    search: true,
    a: 0.25,
    b: 0.46,
  },
  {
    kicker: '02 — LOOK CLOSER',
    title: 'Open any book',
    body: 'Read the description, check the page count and the publication date, then add it to a list in one click.',
    search: false,
    a: 0.48,
    b: 0.64,
  },
  {
    kicker: '03 — BUILD YOUR SHELVES',
    title: 'Keep your shelves in order',
    body: 'Everything you want to read waits in Wants To Read. Finished it? Add it to Read, or make lists of your own.',
    search: false,
    a: 0.67,
    b: 0.9,
  },
]

const TYPED = 'the hobbit'

export function computeIntroFrame(p: number, still = false) {
  const m = smooth(seg(p, 0.72, 0.92)) // geceden sabaha
  const accent = mixVar('shelf', 'primary', m)

  const corridorO = 1 - seg(p, 0.15, 0.25)
  let walls: { width: number; t: string; o: number; visible: boolean }[] = []
  let wallBooks: (Book & { t: string; o: number; visible: boolean })[] = []
  if (corridorO > 0) {
    const walk = smooth(seg(p, 0, 0.22))
    const B = basis(D - walk * 0.5, 1560, -0.3 + walk * 0.12)
    walls = WALLS.map((w) => {
      const pl = place(B, w, CAM_Y - 310)
      const e0 = toCam(B, w.radius * Math.cos(w.a0), w.radius * Math.sin(w.a0)).d
      const e1 = toCam(B, w.radius * Math.cos(w.a1), w.radius * Math.sin(w.a1)).d
      const visible = Math.min(e0, e1) > 12 && pl.p.d < 4400 && pl.nd < 0
      return { width: w.w, t: pl.t, o: fog(pl.p.d, 0.05), visible }
    })
    wallBooks = SLOTS.map((s) => {
      const pl = place(B, s, CAM_Y - PY)
      const visible = pl.p.d > 60 && pl.p.d < 4400 && pl.nd < 0
      return { ...WALL_BOOKS[s.book], t: pl.t, o: fog(pl.p.d, 0.08), visible }
    })
  }

  const shelfO = seg(p, 0.2, 0.28)
  const u = 3 + 4 * seg(p, 0.28, 0.45)
  const s = Math.min(HERO, Math.floor(u) + smooth(smooth(u - Math.floor(u))))
  const insp = smooth(seg(p, 0.47, 0.55))
  const open = smooth(seg(p, 0.53, 0.61)) * (1 - smooth(seg(p, 0.65, 0.69)))
  const fly1 = smooth(seg(p, 0.69, 0.77))
  const fly2 = smooth(seg(p, 0.8, 0.88))

  const tapes = SHELF.map((b, i) => {
    const r = i - s
    const o = smooth(Math.max(0, 1 - Math.abs(r)))
    let x = F(r)
    let y = -o * 0.025 * H
    let z = o * 0.2 * H
    let sc = 1
    let rz = -4.5 * o
    const ry = -90 * o
    let op = 1
    const hero = i === HERO
    if (hero) {
      y = lerp(y, -10, insp)
      rz = lerp(rz, 0, insp)
      sc = lerp(1, 1.4, insp)
      if (fly1 > 0) {
        x = lerp(x, slotX(3), fly1)
        y = lerp(y, slotY(WTR_Y), fly1)
        z = lerp(z, 0, fly1)
        sc = lerp(sc, 0.3, fly1)
      }
      if (fly2 > 0) {
        x = lerp(x, slotX(4), fly2)
        y = lerp(slotY(WTR_Y), slotY(READ_Y), fly2)
      }
    } else {
      op = 1 - insp
      y += insp * 60
    }
    return {
      ...b,
      hero,
      transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) scale(${sc.toFixed(3)}) rotateZ(${rz.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`,
      opacity: op,
      spineShade: o * 0.55,
      coverShade: (1 - o) * 0.5,
      hinge: `rotateY(${(hero ? -165 * open : 0).toFixed(2)}deg)`,
    }
  })
  const active = SHELF[Math.round(s)]

  const listsO = seg(p, 0.64, 0.7)
  const panels = PANELS.map((pn) => {
    const vin = seg(p, pn.a, pn.a + 0.03)
    const vout = 1 - seg(p, pn.b - 0.03, pn.b)
    const v = Math.min(vin, vout)
    return { ...pn, o: v, visible: v > 0, t: `translateY(calc(-50% + ${((1 - vin) * 30 - (1 - vout) * 30).toFixed(1)}px))` }
  })
  const step = p < 0.47 ? 0 : p < 0.66 ? 1 : 2

  return {
    m,
    bg: mixVar('night-deep', 'background', m),
    ink: mixVar('surface', 'foreground', m),
    muted: mixVar('on-night-soft', 'muted', m),
    accent,
    starsO: (1 - m) * 0.9,
    sunO: seg(p, 0.7, 0.86) * (1 - seg(p, 0.9, 1)) * 0.9,
    corridorO,
    walls,
    wallBooks,
    shelfO,
    tapes,
    captionO: seg(p, 0.27, 0.31) * (1 - insp),
    activeTitle: active.title,
    activeAuthor: active.author.toUpperCase(),
    lists: [
      {
        name: 'Wants To Read',
        count: fly1 > 0.5 && fly2 < 0.5 ? '4 books' : '3 books',
        top: `calc(50% + ${WTR_Y - 95}px)`,
        covers: ['spine-2', 'spine-1', 'spine-3'],
      },
      {
        name: 'Read',
        count: fly2 > 0.5 ? '5 books' : '4 books',
        top: `calc(50% + ${READ_Y - 95}px)`,
        covers: ['spine-5', 'ocean', 'spine-4', 'spine-2'],
      },
    ],
    cardBg: fade('surface', 0.07 + 0.93 * m),
    cardLine: m > 0.5 ? fade('primary', 0.45) : fade('surface', 0.3),
    listsO,
    heroO: 1 - seg(p, 0.03, 0.1),
    heroT: `translateY(${(-seg(p, 0, 0.1) * 40).toFixed(1)}px)`,
    panels,
    typed: still ? TYPED : TYPED.slice(0, Math.round(seg(p, 0.29, 0.4) * TYPED.length)),
    dotsO: seg(p, 0.24, 0.28),
    dots: [0, 1, 2].map((i) => ({
      h: i === step ? 28 : 6,
      c: i === step ? accent : m > 0.5 ? fade('foreground', 0.25) : fade('surface', 0.3),
    })),
  }
}

export type IntroFrame = ReturnType<typeof computeIntroFrame>

// Hareket azaltma açıkken kaydırma yerine gösterilen sabit kareler.
export const STILL_FRAMES = [0, 0.35, 0.6, 0.87]
