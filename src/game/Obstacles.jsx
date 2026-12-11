import { forwardRef, useImperativeHandle, useLayoutEffect, useRef } from 'react'
import { LANE_X, game, onReset, registerHit } from './store'

const ROW_COUNT = 14
const CAR_COLORS = ['#c4473a', '#d9d3c7', '#1e4f8f', '#e0b04a', '#5e656e', '#7a2f4d']

function makeRow(z) {
  const open = Math.floor(Math.random() * 3)
  const traffic = Math.random() > 0.48
  const speed = traffic ? 11 + Math.random() * 10 : 0
  const lanes = [0, 1, 2].filter((lane) => lane !== open)
  const count = Math.random() > 0.42 ? 2 : 1
  const picked = count === 2 ? lanes : [lanes[Math.floor(Math.random() * lanes.length)]]
  const items = picked.map((lane) => {
    const type = traffic ? 'car' : Math.random() > 0.55 ? 'barrier' : 'cone'
    return {
      x: LANE_X[lane],
      type,
      color: CAR_COLORS[Math.floor(Math.random() * CAR_COLORS.length)],
      halfW: type === 'cone' ? 0.38 : 0.82,
      halfL: type === 'car' ? 1.85 : 0.4,
    }
  })
  return { z, speed, items }
}

function createRows() {
  return Array.from({ length: ROW_COUNT }, (_, i) => makeRow(-42 - i * 28))
}

function ObstacleVisual({ bind }) {
  const root = useRef(null)
  const cone = useRef(null)
  const barrier = useRef(null)
  const car = useRef(null)
  const paint = useRef(null)

  useLayoutEffect(() => {
    bind({
      show(item) {
        if (!root.current) return
        root.current.visible = true
        root.current.position.x = item.x
        cone.current.visible = item.type === 'cone'
        barrier.current.visible = item.type === 'barrier'
        car.current.visible = item.type === 'car'
        if (item.type === 'car') paint.current.color.set(item.color)
      },
      hide() {
        if (root.current) root.current.visible = false
      },
    })
  }, [bind])

  return (
    <group ref={root} visible={false}>
      <group ref={cone} visible={false}>
        <mesh position={[0, 0.38, 0]} castShadow>
          <coneGeometry args={[0.28, 0.72, 10]} />
          <meshStandardMaterial color="#ff6a1a" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.42, 0]}>
          <cylinderGeometry args={[0.18, 0.2, 0.12, 10]} />
          <meshStandardMaterial color="#f7f4ee" />
        </mesh>
      </group>
      <group ref={barrier} visible={false}>
        <mesh position={[0, 0.55, 0]} castShadow>
          <boxGeometry args={[1.55, 0.72, 0.28]} />
          <meshStandardMaterial color="#f08a1f" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.55, 0.15]}>
          <boxGeometry args={[1.35, 0.16, 0.04]} />
          <meshStandardMaterial color="#f4f1ea" />
        </mesh>
        <mesh position={[-0.55, 0.22, 0]} castShadow>
          <boxGeometry args={[0.08, 0.44, 0.22]} />
          <meshStandardMaterial color="#2b2e33" />
        </mesh>
        <mesh position={[0.55, 0.22, 0]} castShadow>
          <boxGeometry args={[0.08, 0.44, 0.22]} />
          <meshStandardMaterial color="#2b2e33" />
        </mesh>
      </group>
      <group ref={car} visible={false}>
        <mesh position={[0, 0.55, 0]} castShadow>
          <boxGeometry args={[1.55, 0.48, 3.5]} />
          <meshStandardMaterial ref={paint} color="#c4473a" metalness={0.5} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.95, -0.15]} castShadow>
          <boxGeometry args={[1.35, 0.42, 1.7]} />
          <meshStandardMaterial color="#161920" metalness={0.25} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.98, -0.2]}>
          <boxGeometry args={[1.2, 0.26, 1.35]} />
          <meshStandardMaterial color="#b9dff2" roughness={0.05} metalness={0.05} transparent opacity={0.72} />
        </mesh>
        <mesh position={[0, 0.46, -1.78]}>
          <boxGeometry args={[1.15, 0.1, 0.06]} />
          <meshStandardMaterial color="#fff1cc" emissive="#fff1cc" emissiveIntensity={1.6} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.46, 1.76]}>
          <boxGeometry args={[1.15, 0.08, 0.06]} />
          <meshStandardMaterial color="#ff3b30" emissive="#ff3b30" emissiveIntensity={1.3} toneMapped={false} />
        </mesh>
        {[
          [-0.62, 0.28, -1.15],
          [0.62, 0.28, -1.15],
          [-0.62, 0.28, 1.15],
          [0.62, 0.28, 1.15],
        ].map((p, i) => (
          <mesh key={i} position={p} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.28, 0.28, 0.2, 10]} />
            <meshStandardMaterial color="#111111" roughness={0.75} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

export const Obstacles = forwardRef(function Obstacles(_, ref) {
  const rows = useRef(createRows())
  const groups = useRef([])
  const slots = useRef(Array.from({ length: ROW_COUNT }, () => [null, null]))

  const apply = (index, row) => {
    const group = groups.current[index]
    if (group) group.position.z = row.z
    for (let s = 0; s < 2; s++) {
      const api = slots.current[index][s]
      const item = row.items[s]
      if (!api) continue
      if (item) api.show(item)
      else api.hide()
    }
  }

  useImperativeHandle(ref, () => ({
    update(dt) {
      const list = rows.current
      for (const row of list) row.z += (game.speed - row.speed) * dt

      let furthest = Infinity
      for (const row of list) furthest = Math.min(furthest, row.z)

      for (let i = 0; i < list.length; i++) {
        if (list[i].z > 18) {
          const next = makeRow(furthest - (26 + Math.random() * 18))
          list[i] = next
          furthest = next.z
          apply(i, next)
          continue
        }
        const group = groups.current[i]
        if (group) group.position.z = list[i].z
        if (game.invuln > 0 || game.over) continue
        const hz = game.carHalfLength || 2.2
        const hx = game.carHalfWidth || 1.05
        const row = list[i]
        if (Math.abs(row.z) > hz + 2.4) continue
        for (const item of row.items) {
          if (Math.abs(row.z) < hz + item.halfL && Math.abs(item.x - game.x) < hx + item.halfW) {
            registerHit(item.x)
            break
          }
        }
      }
    },
    reset() {
      rows.current = createRows()
      rows.current.forEach((row, i) => apply(i, row))
    },
  }))

  useLayoutEffect(() => {
    rows.current.forEach((row, i) => apply(i, row))
    return onReset(() => {
      rows.current = createRows()
      rows.current.forEach((row, i) => apply(i, row))
    })
  }, [])

  return (
    <group>
      {rows.current.map((row, i) => (
        <group key={i} ref={(el) => (groups.current[i] = el)} position={[0, 0, row.z]}>
          {[0, 1].map((s) => (
            <ObstacleVisual
              key={s}
              bind={(api) => {
                slots.current[i][s] = api
              }}
            />
          ))}
        </group>
      ))}
    </group>
  )
})
