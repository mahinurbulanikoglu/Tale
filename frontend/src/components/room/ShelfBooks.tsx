import { Html, useGLTF } from '@react-three/drei'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { BoxGeometry, Color, Float32BufferAttribute, type MeshBasicMaterial, Quaternion, Vector3 } from 'three'
import { MAX_SHELF_SLOTS } from '../../api/shelf'
import type { ShelfPlacement } from '../../api/types'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'
import { spineIndexFor } from '../../lib/spine'
import { ROOM_URL, SHELF_BOOKS } from './sceneConfig'

type Slot = { position: Vector3; quaternion: Quaternion; width: number; rowHeight: number }

type ShelfBooksProps = {
  placements: ShelfPlacement[]
  freshSlot: number | null
  selectedId: number | null
  onSelect: (placement: ShelfPlacement) => void
}

const HIGHLIGHT = new Color('#ffe2a8')

function useSlots() {
  const { scene } = useGLTF(ROOM_URL)
  return useMemo(() => {
    scene.updateMatrixWorld(true)
    const slots: Slot[] = []
    scene.traverse((object) => {
      const match = /^slot_(\d{3})$/.exec(object.name)
      if (!match || Number(match[1]) >= MAX_SHELF_SLOTS) return
      const position = new Vector3()
      const quaternion = new Quaternion()
      object.matrixWorld.decompose(position, quaternion, new Vector3())
      slots[Number(match[1])] = {
        position,
        quaternion,
        width: Number(object.userData.slot_width ?? 0.13),
        rowHeight: Number(object.userData.row_height ?? 0.42),
      }
    })
    return slots
  }, [scene])
}

// Birim kutu; her yüzün rengi sabit bir gölge oranıyla çarpılır (+x, -x, +y, -y, +z, -z).
function createBookGeometry() {
  const geometry = new BoxGeometry(1, 1, 1)
  const { side, top, bottom, spine, back } = SHELF_BOOKS.faces
  const colors = [side, side, top, bottom, spine, back].flatMap((shade) => Array(12).fill(shade) as number[])
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return geometry
}

function readSpinePalette() {
  const style = getComputedStyle(document.documentElement)
  return [1, 2, 3, 4, 5].map((i) => style.getPropertyValue(`--color-spine-${i}`).trim() || '#5a3a24')
}

function seeded(seed: number) {
  let state = seed >>> 0 || 1
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 2 ** 32
  }
}

const between = ([min, max]: readonly [number, number], t: number) => min + (max - min) * t

type ShelfBookProps = {
  placement: ShelfPlacement
  slot: Slot
  geometry: BoxGeometry
  color: string
  fresh: boolean
  selected: boolean
  onSelect: (placement: ShelfPlacement) => void
}

function ShelfBook({ placement, slot, geometry, color, fresh, selected, onSelect }: ShelfBookProps) {
  const material = useRef<MeshBasicMaterial>(null)
  const [hovered, setHovered] = useState(false)
  const reduceMotion = usePrefersReducedMotion()

  const size = useMemo(() => {
    const random = seeded(placement.bookListItemId)
    const thickness = between(SHELF_BOOKS.thickness, random()) * slot.width
    const height = Math.min(between(SHELF_BOOKS.height, random()), slot.rowHeight - 0.04)
    return [thickness, height, between(SHELF_BOOKS.depth, random())] as const
  }, [placement.bookListItemId, slot])

  const base = useMemo(() => new Color(color).multiplyScalar(SHELF_BOOKS.shade), [color])

  useFrame(({ clock }) => {
    if (!material.current) return
    let glow = hovered || selected ? 0.3 : 0
    if (fresh) glow = reduceMotion ? 0.45 : 0.3 + 0.25 * Math.sin(clock.elapsedTime * 5)
    material.current.color.copy(base).lerp(HIGHLIGHT, glow)
  })

  useEffect(() => {
    if (!hovered) return
    document.body.style.cursor = 'pointer'
    return () => {
      document.body.style.cursor = ''
    }
  }, [hovered])

  function handleClick(event: ThreeEvent<MouseEvent>) {
    event.stopPropagation()
    if (event.delta > 4) return
    onSelect(placement)
  }

  const [, height] = size
  return (
    <group position={slot.position} quaternion={slot.quaternion}>
      <mesh
        geometry={geometry}
        position={[0, height / 2, SHELF_BOOKS.frontOffset]}
        scale={size}
        onClick={handleClick}
        onPointerOver={(event) => {
          event.stopPropagation()
          setHovered(true)
        }}
        onPointerOut={() => setHovered(false)}
      >
        <meshBasicMaterial ref={material} vertexColors />
      </mesh>
      {hovered && (
        <Html position={[0, height + 0.05, SHELF_BOOKS.frontOffset]} center pointerEvents="none">
          <span className="block max-w-56 truncate rounded-full border border-gold-light/60 bg-night-deep/90 px-3 py-1 text-[13px] font-semibold whitespace-nowrap text-surface">
            {placement.book.title}
          </span>
        </Html>
      )}
    </group>
  )
}

function ShelfBooks({ placements, freshSlot, selectedId, onSelect }: ShelfBooksProps) {
  const slots = useSlots()
  const geometry = useMemo(() => createBookGeometry(), [])
  const palette = useMemo(() => readSpinePalette(), [])

  useEffect(() => () => geometry.dispose(), [geometry])

  return placements.map((placement) => {
    const slot = slots[placement.slotIndex]
    if (!slot) return null
    return (
      <ShelfBook
        key={placement.id}
        placement={placement}
        slot={slot}
        geometry={geometry}
        color={palette[spineIndexFor(placement.book.title)]}
        fresh={placement.slotIndex === freshSlot}
        selected={placement.id === selectedId}
        onSelect={onSelect}
      />
    )
  })
}

export default ShelfBooks
