import { OrbitControls, PerspectiveCamera, useAnimations, useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { type ReactNode, useEffect, useMemo, useRef } from 'react'
import { type Group, type Object3D, PerspectiveCamera as ThreeCamera, Vector3 } from 'three'
import { CHARACTER_LIGHTS, ROOM_URL, VIEW_LIMITS, WOMAN_URL } from './sceneConfig'

function Room() {
  const { scene } = useGLTF(ROOM_URL)

  const flames = useMemo(() => {
    const list: Object3D[] = []
    scene.traverse((object) => {
      if (object.name.startsWith('flame_')) list.push(object)
    })
    return list
  }, [scene])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    flames.forEach((flame, i) => {
      const flicker = 1 + Math.sin(t * 9 + i * 1.7) * 0.07 + Math.sin(t * 23 + i * 0.6) * 0.04
      flame.scale.set(1, flicker, 1)
    })
  })

  return <primitive object={scene} />
}

function Woman() {
  const group = useRef<Group>(null)
  const { scene, animations } = useGLTF(WOMAN_URL)
  const { actions, names } = useAnimations(animations, group)

  useEffect(() => {
    const action = actions[names[0]]
    action?.reset().fadeIn(0.3).play()
    return () => {
      action?.fadeOut(0.3)
    }
  }, [actions, names])

  return (
    <group ref={group}>
      <primitive object={scene} />
    </group>
  )
}

function CameraRig() {
  const { cameras } = useGLTF(ROOM_URL)

  const view = useMemo(() => {
    const source = cameras[0] as ThreeCamera
    source.updateWorldMatrix(true, false)
    const position = new Vector3().setFromMatrixPosition(source.matrixWorld)
    const direction = source.getWorldDirection(new Vector3())
    const target = position.clone().addScaledVector(direction, VIEW_LIMITS.targetDistance)
    const azimuth = Math.atan2(position.x - target.x, position.z - target.z)
    const polar = Math.acos((position.y - target.y) / position.distanceTo(target))
    return { position, target, fov: source.fov, azimuth, polar }
  }, [cameras])

  return (
    <>
      <PerspectiveCamera makeDefault position={view.position} fov={view.fov} near={0.1} far={60} />
      <OrbitControls
        target={view.target}
        enablePan={false}
        enableDamping
        minDistance={VIEW_LIMITS.minDistance}
        maxDistance={VIEW_LIMITS.maxDistance}
        minAzimuthAngle={view.azimuth - VIEW_LIMITS.azimuth}
        maxAzimuthAngle={view.azimuth + VIEW_LIMITS.azimuth}
        minPolarAngle={view.polar - VIEW_LIMITS.polar}
        maxPolarAngle={view.polar + VIEW_LIMITS.polar}
      />
    </>
  )
}

function RoomScene({ children }: { children?: ReactNode }) {
  const { ambient, candle, fire } = CHARACTER_LIGHTS
  return (
    <>
      <CameraRig />
      <ambientLight color={ambient.color} intensity={ambient.intensity} />
      <pointLight color={candle.color} intensity={candle.intensity} position={candle.position} decay={2} />
      <pointLight color={fire.color} intensity={fire.intensity} position={fire.position} decay={2} />
      <Room />
      <Woman />
      {children}
    </>
  )
}

useGLTF.preload(ROOM_URL)
useGLTF.preload(WOMAN_URL)

export default RoomScene
