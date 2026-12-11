import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import { Experience } from './game/Experience'
import { HUD } from './ui/HUD'
import { Loader } from './ui/Loader'

export default function App() {
  return (
    <div className="app">
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ fov: 55, near: 0.1, far: 320, position: [0, 2.6, 7.2] }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1.08
          gl.shadowMap.type = THREE.PCFSoftShadowMap
          gl.outputColorSpace = THREE.SRGBColorSpace
        }}
      >
        <color attach="background" args={['#0c1018']} />
        <fog attach="fog" args={['#2a1c18', 32, 128]} />
        <Experience />
      </Canvas>
      <Loader />
      <HUD />
    </div>
  )
}
