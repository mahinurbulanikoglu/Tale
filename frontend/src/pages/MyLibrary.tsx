import { useProgress } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { Suspense } from 'react'
import Navbar from '../components/Navbar'
import RoomScene from '../components/room/RoomScene'
import SceneErrorBoundary from '../components/room/SceneErrorBoundary'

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
  return (
    <div className="relative h-dvh min-h-140 overflow-hidden bg-foreground">
      <h1 className="sr-only">My Library</h1>
      <SceneErrorBoundary fallback={<SceneError />}>
        <Canvas flat dpr={[1, 1.5]} className="absolute inset-0">
          <Suspense fallback={null}>
            <RoomScene />
          </Suspense>
        </Canvas>
        <LoadingOverlay />
      </SceneErrorBoundary>
      <Navbar variant="overlay" />
    </div>
  )
}

export default MyLibrary
