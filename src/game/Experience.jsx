import { Suspense, useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { Car } from './Car'
import { Road } from './Road'
import { Obstacles } from './Obstacles'
import { bindInput, game, step } from './store'
import { createAudio } from './audio'

const _desired = new THREE.Vector3()
const _look = new THREE.Vector3()
const _lookCur = new THREE.Vector3(0, 0.8, -8)

function StudioEnv() {
  const { gl, scene } = useThree()
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = env
    scene.environmentIntensity = 0.72
    return () => {
      env.dispose()
      pmrem.dispose()
    }
  }, [gl, scene])
  return null
}

function SkyDome() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {},
        vertexShader: `
          varying vec3 vPos;
          void main() {
            vPos = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          varying vec3 vPos;
          void main() {
            float h = normalize(vPos).y;
            vec3 top = vec3(0.025, 0.035, 0.08);
            vec3 mid = vec3(0.09, 0.07, 0.14);
            vec3 hor = vec3(0.78, 0.36, 0.16);
            float dusk = smoothstep(-0.08, 0.22, h);
            vec3 col = mix(hor, mid, dusk);
            col = mix(col, top, smoothstep(0.08, 0.62, h));
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    [],
  )
  return (
    <mesh frustumCulled={false}>
      <sphereGeometry args={[240, 32, 24]} />
      <primitive object={material} attach="material" />
    </mesh>
  )
}

export function Experience() {
  const rig = useRef(null)
  const road = useRef(null)
  const obstacles = useRef(null)
  const audio = useMemo(() => createAudio(), [])
  const hits = useRef(0)
  const sun = useRef(null)

  useEffect(() => bindInput(), [])

  useEffect(() => {
    const arm = () => audio.ensure()
    window.addEventListener('pointerdown', arm)
    window.addEventListener('keydown', arm)
    return () => {
      window.removeEventListener('pointerdown', arm)
      window.removeEventListener('keydown', arm)
    }
  }, [audio])

  useEffect(() => {
    const light = sun.current
    if (!light) return
    light.target.position.set(0, 0, -8)
    light.parent?.add(light.target)
  }, [])

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    step(dt)
    rig.current?.userData.carApi?.update(dt)
    road.current?.update(dt)
    obstacles.current?.update(dt)
    audio.update(game)
    if (game.hits > hits.current) audio.hit()
    hits.current = game.hits

    const camera = state.camera
    const speedFov = 55 + Math.min(4, Math.abs(game.speed) * 3.6 * 0.03)
    const fov = game.boosting ? 72 : speedFov
    camera.fov = THREE.MathUtils.damp(camera.fov, fov, 4.5, dt)
    camera.updateProjectionMatrix()

    const x = game.x
    if (game.view === 'hood') {
      _desired.set(x, 1.15, -1.05)
      _look.set(x + game.steer * 0.6, 0.92, -18)
    } else {
      _desired.set(x * 0.72, 2.55, 6.8)
      _look.set(x * 0.32, 0.78, -9)
    }
    _desired.x += Math.sin(game.time * 54) * game.shake * 0.18
    _desired.y += Math.cos(game.time * 47) * game.shake * 0.1
    const follow = 1 - Math.exp(-(game.view === 'hood' ? 10 : 4.2) * dt)
    camera.position.lerp(_desired, follow)
    _lookCur.lerp(_look, 1 - Math.exp(-8 * dt))
    camera.lookAt(_lookCur)
    if (game.view === 'chase') camera.rotateZ(-game.steer * 0.035)
  })

  return (
    <>
      <StudioEnv />
      <SkyDome />
      <hemisphereLight args={['#ffd2ae', '#1a2038', 0.62]} />
      <ambientLight intensity={0.16} />
      <directionalLight
        ref={sun}
        position={[14, 16, 10]}
        intensity={2.35}
        color="#ffd2a6"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={70}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-24}
        shadow-bias={-0.00035}
        shadow-normalBias={0.04}
      />
      <directionalLight position={[-12, 6, -10]} intensity={0.28} color="#7f92ff" />

      <Road ref={road} />
      <Obstacles ref={obstacles} />
      <Suspense fallback={null}>
        <Car rigRef={rig} />
      </Suspense>
    </>
  )
}
