import { useProgress } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { Suspense, useEffect, useState } from 'react'
import { describeError } from '../api/client'
import type { PendingShelfBook, ShelfPlacement } from '../api/types'
import Navbar from '../components/Navbar'
import RoomScene from '../components/room/RoomScene'
import SceneErrorBoundary from '../components/room/SceneErrorBoundary'
import { SHELF_BOOKS } from '../components/room/sceneConfig'
import ShelfBookCard from '../components/room/ShelfBookCard'
import ShelfBooks from '../components/room/ShelfBooks'
import ShelfPanel from '../components/room/ShelfPanel'
import { firstFreeSlot, usePlaceOnShelf, useRemoveFromShelf, useShelf } from '../hooks/useShelf'

const THIS_YEAR = new Date().getFullYear()
const YEARS = [THIS_YEAR - 1, THIS_YEAR]
const TOAST_MS = 3000

function LoadingOverlay() {
  const { active, progress } = useProgress()
  if (!active) return null
  return (
    <div className="absolute inset-0 grid place-items-center bg-foreground" role="status">
      <p className="font-serif text-xl text-surface">Lighting the fire… {Math.round(progress)}%</p>
    </div>
  )
}

function SceneError() {
  return (
    <div className="absolute inset-0 grid place-items-center bg-foreground px-6 text-center" role="alert">
      <p className="max-w-md text-surface">
        Your library could not be opened. Please refresh the page, or try a browser with WebGL enabled.
      </p>
    </div>
  )
}

function MyLibrary() {
  const [year, setYear] = useState(THIS_YEAR)
  const [panelOpen, setPanelOpen] = useState(false)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [freshSlot, setFreshSlot] = useState<number | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const shelf = useShelf(year)
  const place = usePlaceOnShelf(year)
  const remove = useRemoveFromShelf(year)

  const placed = shelf.data?.placed ?? []
  const pendingCount = shelf.data?.pending.length ?? 0
  const selected = placed.find((p) => p.id === selectedId) ?? null

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), TOAST_MS)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    if (freshSlot === null) return
    const timer = window.setTimeout(() => setFreshSlot(null), SHELF_BOOKS.freshMs)
    return () => window.clearTimeout(timer)
  }, [freshSlot])

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      if (selectedId !== null) setSelectedId(null)
      else setPanelOpen(false)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [selectedId])

  function changeYear(next: number) {
    setYear(next)
    setSelectedId(null)
    setFreshSlot(null)
  }

  function handlePlace(item: PendingShelfBook) {
    const slotIndex = firstFreeSlot(placed)
    if (slotIndex === null) return
    place.mutate(
      { bookListItemId: item.bookListItemId, slotIndex },
      {
        onSuccess: () => {
          setFreshSlot(slotIndex)
          setToast(`“${item.book.title}” is on the shelf`)
        },
        onError: (error) => setToast(describeError(error)),
      },
    )
  }

  function handleRemove(placement: ShelfPlacement) {
    remove.mutate(placement.id, {
      onSuccess: () => {
        setSelectedId(null)
        setToast(`“${placement.book.title}” is waiting to be shelved again`)
      },
      onError: (error) => setToast(describeError(error)),
    })
  }

  return (
    <div className="relative h-dvh min-h-140 overflow-hidden bg-foreground">
      <h1 className="sr-only">My Library</h1>
      <SceneErrorBoundary fallback={<SceneError />}>
        <Canvas flat dpr={[1, 1.5]} className="absolute inset-0" onPointerMissed={() => setSelectedId(null)}>
          <Suspense fallback={null}>
            <RoomScene>
              <ShelfBooks
                placements={placed}
                freshSlot={freshSlot}
                selectedId={selectedId}
                onSelect={(placement) => setSelectedId(placement.id)}
              />
            </RoomScene>
          </Suspense>
        </Canvas>
        <LoadingOverlay />
      </SceneErrorBoundary>
      <Navbar variant="overlay" />

      {!panelOpen && (
        <button
          type="button"
          onClick={() => setPanelOpen(true)}
          aria-expanded={false}
          aria-controls="shelf-panel"
          className="absolute top-20 right-4 z-10 flex h-11 items-center gap-2 rounded-full border border-gold-light/50 bg-night-deep/80 px-4 font-semibold text-surface hover:bg-night-deep"
        >
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 4v16M9 4v16M14 5l4 15M3 20h18" />
          </svg>
          My shelves
          {pendingCount > 0 && (
            <span className="rounded-full bg-primary-hover px-2 py-0.5 text-xs font-bold">
              {pendingCount}
              <span className="sr-only"> waiting</span>
            </span>
          )}
        </button>
      )}

      {panelOpen && (
        <ShelfPanel
          id="shelf-panel"
          year={year}
          years={YEARS}
          onYearChange={changeYear}
          shelf={shelf}
          placingId={place.isPending ? place.variables.bookListItemId : null}
          onPlace={handlePlace}
          onClose={() => setPanelOpen(false)}
        />
      )}

      {selected && (
        <ShelfBookCard
          placement={selected}
          removing={remove.isPending}
          onRemove={() => handleRemove(selected)}
          onClose={() => setSelectedId(null)}
        />
      )}

      <div role="status" className="pointer-events-none absolute top-20 left-1/2 z-30 -translate-x-1/2">
        {toast && (
          <p className="rounded-full bg-surface px-5 py-3 font-bold whitespace-nowrap text-foreground shadow-float">{toast}</p>
        )}
      </div>
    </div>
  )
}

export default MyLibrary
