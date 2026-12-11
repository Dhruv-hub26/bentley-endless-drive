import { forwardRef, useImperativeHandle, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { game } from './store'

const SEG_LEN = 40
const SEG_COUNT = 8

function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function makeAsphaltTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#23262f'
  ctx.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 5000; i++) {
    const v = 18 + Math.random() * 50
    ctx.fillStyle = `rgba(${v},${v},${v + 6},${0.08 + Math.random() * 0.16})`
    ctx.fillRect(Math.random() * 256, Math.random() * 256, Math.random() * 3, Math.random() * 3)
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.18)'
  ctx.lineWidth = 2
  for (let i = 0; i < 10; i++) {
    ctx.beginPath()
    ctx.moveTo(0, i * 26 + 4)
    ctx.lineTo(256, i * 26 + 10)
    ctx.stroke()
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(2, 10)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

function makeGlowTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64
  const ctx = canvas.getContext('2d')
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 32)
  g.addColorStop(0, 'rgba(255,226,186,1)')
  g.addColorStop(0.25, 'rgba(255,176,90,0.7)')
  g.addColorStop(1, 'rgba(255,140,40,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function Segment({ seed, asphalt, glow }) {
  const decor = useMemo(() => {
    const rand = mulberry32(seed * 97 + 13)
    const trees = []
    for (const side of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        trees.push({
          x: side * (13.2 + rand() * 7.5),
          z: -16 + k * 13 + rand() * 3.5,
          h: 1.7 + rand() * 2.1,
          r: 0.65 + rand() * 0.7,
          shade: rand(),
        })
      }
    }
    const lampSide = seed % 2 === 0 ? 1 : -1
    return {
      trees,
      lamps: [
        { x: lampSide * 9.55, z: -10 },
        { x: -lampSide * 9.55, z: 10 },
      ],
    }
  }, [seed])

  const dashes = [-16, -8, 0, 8, 16]

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.08, 0]} receiveShadow>
        <planeGeometry args={[88, SEG_LEN]} />
        <meshStandardMaterial color="#090b10" roughness={1} metalness={0} />
      </mesh>

      <mesh position={[0, -0.08, 0]} receiveShadow castShadow>
        <boxGeometry args={[16, 0.16, SEG_LEN]} />
        <meshStandardMaterial map={asphalt} color="#b7becb" roughness={0.62} metalness={0.42} envMapIntensity={0.85} />
      </mesh>

      <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[15.6, SEG_LEN]} />
        <meshStandardMaterial
          color="#9aa3b5"
          roughness={0.18}
          metalness={0.9}
          transparent
          opacity={0.16}
          envMapIntensity={1.4}
          depthWrite={false}
        />
      </mesh>

      {[-8 / 3, 8 / 3].map((x) =>
        dashes.map((z) => (
          <mesh key={`${x}-${z}`} position={[x, 0.012, z]} receiveShadow>
            <boxGeometry args={[0.14, 0.02, 2.35]} />
            <meshStandardMaterial color="#f4f1e8" roughness={0.45} emissive="#fff4d2" emissiveIntensity={0.08} />
          </mesh>
        )),
      )}

      {[-1, 1].map((side) => (
        <mesh key={`edge-${side}`} position={[side * 7.72, 0.012, 0]}>
          <boxGeometry args={[0.1, 0.02, SEG_LEN]} />
          <meshStandardMaterial color="#f0c14a" roughness={0.4} emissive="#c47a22" emissiveIntensity={0.18} />
        </mesh>
      ))}

      {[-1, 1].map((side) => (
        <group key={`curb-${side}`}>
          <mesh position={[side * 8.35, 0.08, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.55, 0.28, SEG_LEN]} />
            <meshStandardMaterial color="#6a7078" roughness={0.78} metalness={0.08} />
          </mesh>
          <mesh position={[side * 10.15, 0.42, 0]} castShadow>
            <boxGeometry args={[0.12, 0.42, SEG_LEN]} />
            <meshStandardMaterial color="#9aa3af" roughness={0.32} metalness={0.78} />
          </mesh>
          {[-15, -5, 5, 15].map((z) => (
            <mesh key={z} position={[side * 10.15, 0.22, z]} castShadow>
              <boxGeometry args={[0.16, 0.44, 0.12]} />
              <meshStandardMaterial color="#7f8792" metalness={0.7} roughness={0.35} />
            </mesh>
          ))}
        </group>
      ))}

      {decor.lamps.map((lamp, i) => (
        <group key={i} position={[lamp.x, 0, lamp.z]}>
          <mesh position={[0, 2.1, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.09, 4.2, 8]} />
            <meshStandardMaterial color="#2c313a" metalness={0.6} roughness={0.4} />
          </mesh>
          <mesh position={[Math.sign(lamp.x) * -0.55, 4.15, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.045, 0.045, 1.15, 6]} />
            <meshStandardMaterial color="#2c313a" metalness={0.6} roughness={0.4} />
          </mesh>
          <mesh position={[Math.sign(lamp.x) * -1.05, 4.02, 0]}>
            <boxGeometry args={[0.34, 0.12, 0.22]} />
            <meshStandardMaterial color="#ffd7a4" emissive="#ffb15a" emissiveIntensity={2.4} toneMapped={false} />
          </mesh>
          <sprite position={[Math.sign(lamp.x) * -1.05, 4.02, 0]} scale={[2.4, 2.4, 1]}>
            <spriteMaterial map={glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
          </sprite>
        </group>
      ))}

      {decor.trees.map((tree, i) => (
        <group key={i} position={[tree.x, 0, tree.z]}>
          <mesh position={[0, tree.h * 0.22, 0]} castShadow>
            <cylinderGeometry args={[0.08, 0.12, tree.h * 0.5, 5]} />
            <meshStandardMaterial color="#3a2a22" roughness={0.9} />
          </mesh>
          <mesh position={[0, tree.h * 0.55, 0]} castShadow>
            <coneGeometry args={[tree.r, tree.h, 6]} />
            <meshStandardMaterial color={tree.shade > 0.5 ? '#1d4036' : '#16382f'} roughness={0.85} />
          </mesh>
          <mesh position={[0, tree.h * 0.95, 0]}>
            <coneGeometry args={[tree.r * 0.72, tree.h * 0.55, 6]} />
            <meshStandardMaterial color={tree.shade > 0.5 ? '#245446' : '#1c463b'} roughness={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

export const Road = forwardRef(function Road(_, ref) {
  const groups = useRef([])
  const z = useRef(Array.from({ length: SEG_COUNT }, (_, i) => -i * SEG_LEN))
  const asphalt = useMemo(() => makeAsphaltTexture(), [])
  const glow = useMemo(() => makeGlowTexture(), [])

  useLayoutEffect(() => {
    z.current.forEach((pz, i) => {
      if (groups.current[i]) groups.current[i].position.z = pz
    })
  }, [])

  useImperativeHandle(ref, () => ({
    update(dt) {
      const span = SEG_LEN * SEG_COUNT
      const maxZ = SEG_LEN * 0.75
      for (let i = 0; i < SEG_COUNT; i++) {
        let pz = z.current[i] + game.speed * dt
        if (pz > maxZ) pz -= span
        if (pz < maxZ - span) pz += span
        z.current[i] = pz
        const group = groups.current[i]
        if (group) group.position.z = pz
      }
    },
  }))

  return (
    <group>
      {z.current.map((pz, i) => (
        <group key={i} ref={(el) => (groups.current[i] = el)} position={[0, 0, pz]}>
          <Segment seed={i + 1} asphalt={asphalt} glow={glow} />
        </group>
      ))}
    </group>
  )
})
