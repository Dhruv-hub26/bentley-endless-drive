import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useGLTF } from '@react-three/drei'
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js'
import { game } from './store'

const _steerQ = new THREE.Quaternion()
const _spinQ = new THREE.Quaternion()
const _yAxis = new THREE.Vector3(0, 1, 0)

export const MODEL_URL = '/models/vehicle_blue_train_bentley.glb'

const WHEEL_SPECS = [
  { names: ['Wheel_FL_01', 'Wheel_FL.001'], spin: 1, front: true },
  { names: ['Wheel_FR_02', 'Wheel_FR.001'], spin: -1, front: true },
  { names: ['Wheel_BL_03', 'Wheel_BL.001'], spin: 1, front: false },
  { names: ['Wheel_BR_04', 'Wheel_BR.001'], spin: -1, front: false },
]

function findNode(root, names) {
  for (const name of names) {
    const node = root.getObjectByName(name)
    if (node) return node
  }
  return null
}

export function Car({ rigRef }) {
  const { scene } = useGLTF(MODEL_URL)
  const cloned = useMemo(() => cloneSkinned(scene), [scene])
  const wheels = useRef([])
  const glowMats = useRef([])
  const localUp = useRef(new THREE.Vector3(0, 1, 0))
  const visual = useRef({ pitch: 0, roll: 0, steer: 0 })
  const exhaust = useRef([])
  const tail = useRef(null)
  const spotL = useRef(null)
  const spotR = useRef(null)

  useLayoutEffect(() => {
    const model = cloned
    model.position.set(0, 0, 0)
    model.quaternion.identity()
    model.scale.set(1, 1, 1)
    model.updateMatrixWorld(true)

    const fl = findNode(model, ['Wheel_FL_01', 'Wheel_FL.001'])
    const fr = findNode(model, ['Wheel_FR_02', 'Wheel_FR.001'])
    const bl = findNode(model, ['Wheel_BL_03', 'Wheel_BL.001'])
    const br = findNode(model, ['Wheel_BR_04', 'Wheel_BR.001'])

    const names = []
    model.traverse((obj) => {
      if (obj.name) names.push(obj.name)
    })
    console.info('[bentley] nodes', names.join(', '))

    if (fl && fr && bl && br) {
      const front = new THREE.Vector3()
      const rear = new THREE.Vector3()
      const tmp = new THREE.Vector3()
      fl.getWorldPosition(front)
      fr.getWorldPosition(tmp)
      front.add(tmp).multiplyScalar(0.5)
      bl.getWorldPosition(rear)
      br.getWorldPosition(tmp)
      rear.add(tmp).multiplyScalar(0.5)
      const forward = front.sub(rear)
      forward.y = 0
      if (forward.lengthSq() > 1e-6) {
        forward.normalize()
        const yaw = new THREE.Quaternion().setFromUnitVectors(forward, new THREE.Vector3(0, 0, -1))
        model.quaternion.copy(yaw)
      }
    }

    model.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(model)
    const size = box.getSize(new THREE.Vector3())
    const width = Math.max(size.x, 0.001)
    model.scale.setScalar(2.1 / width)
    model.updateMatrixWorld(true)

    box.setFromObject(model)
    const center = box.getCenter(new THREE.Vector3())
    model.position.x -= center.x
    model.position.y -= box.min.y
    model.position.z -= center.z
    model.updateMatrixWorld(true)

    box.setFromObject(model)
    const fitted = box.getSize(new THREE.Vector3())
    game.carHalfWidth = fitted.x * 0.5
    game.carHalfLength = fitted.z * 0.5
    console.info(
      '[bentley] size',
      fitted.x.toFixed(2),
      fitted.y.toFixed(2),
      fitted.z.toFixed(2),
      'wheels',
      [fl, fr, bl, br].map((n) => n?.name || 'missing').join(', '),
    )

    const glow = []
    const shared = new Map()
    model.traverse((obj) => {
      if (!obj.isMesh) return
      obj.castShadow = true
      obj.receiveShadow = true
      if (obj.isSkinnedMesh) obj.frustumCulled = false
      const source = Array.isArray(obj.material) ? obj.material : [obj.material]
      const next = source.map((mat) => {
        if (!mat) return mat
        if (!shared.has(mat.uuid)) shared.set(mat.uuid, mat.clone())
        return shared.get(mat.uuid)
      })
      obj.material = Array.isArray(obj.material) ? next : next[0]
      next.forEach((mat) => {
        if (!mat) return
        if (mat.name === 'Glow') {
          mat.emissive = new THREE.Color('#fff3cf')
          mat.emissiveIntensity = 3.2
          mat.toneMapped = false
          glow.push(mat)
        }
        if (mat.name === 'Glass') {
          mat.transparent = true
          mat.opacity = 0.45
          mat.roughness = 0.08
          mat.metalness = 0.05
          mat.envMapIntensity = 1.5
          mat.depthWrite = false
        }
        if (mat.name === 'Body') {
          mat.envMapIntensity = 1.2
        }
      })
    })
    glowMats.current = glow

    const found = []
    for (const spec of WHEEL_SPECS) {
      const bone = findNode(model, spec.names)
      if (!bone) continue
      found.push({
        bone,
        spin: spec.spin,
        front: spec.front,
        rest: bone.quaternion.clone(),
      })
    }
    wheels.current = found
    if (found.length) {
      const probe = new THREE.Vector3()
      let radius = 0
      for (const wheel of found) {
        wheel.bone.getWorldPosition(probe)
        radius += probe.y
      }
      game.wheelRadius = Math.max(0.22, radius / found.length)
    }

    const frontBone = found.find((w) => w.front)?.bone
    if (frontBone?.parent) {
      frontBone.parent.updateWorldMatrix(true, false)
      const inv = new THREE.Matrix4().copy(frontBone.parent.matrixWorld).invert()
      localUp.current.copy(new THREE.Vector3(0, 1, 0)).transformDirection(inv).normalize()
    }

    const halfZ = fitted.z * 0.5
    const nose = -halfZ + 0.05
    const tailZ = halfZ - 0.12
    ;[spotL.current, spotR.current].forEach((spot, i) => {
      if (!spot || !rigRef.current) return
      const x = i === 0 ? -0.55 : 0.55
      spot.position.set(x, fitted.y * 0.42, nose + 0.35)
      spot.target.position.set(x, 0.35, nose - 12)
      if (!spot.userData.aimed) {
        rigRef.current.add(spot.target)
        spot.userData.aimed = true
      }
    })
    exhaust.current.forEach((mesh, i) => {
      if (mesh) mesh.position.set(i === 0 ? -0.42 : 0.42, 0.34, tailZ)
    })
    if (tail.current) tail.current.position.set(0, 0.48, tailZ + 0.05)
  }, [cloned, rigRef])

  const api = useMemo(
    () => ({
      update(dt) {
        const rig = rigRef.current
        if (!rig) return
        const v = visual.current
        const pitchTarget = THREE.MathUtils.clamp(-game.accel * 0.01, -0.045, 0.055)
        const rollTarget = THREE.MathUtils.clamp(
          -game.steer * 0.1 * Math.min(1, Math.abs(game.speed) / 22),
          -0.09,
          0.09,
        )
        v.pitch = THREE.MathUtils.damp(v.pitch, pitchTarget, 5, dt)
        v.roll = THREE.MathUtils.damp(v.roll, rollTarget, 6, dt)
        v.steer = THREE.MathUtils.damp(v.steer, -game.steer * 0.42, 12, dt)

        const bob = Math.sin(game.time * 26) * Math.min(0.012, Math.abs(game.speed) * 0.00018)
        rig.position.set(game.x, bob, 0)
        rig.rotation.set(v.pitch, 0, v.roll)

        _steerQ.setFromAxisAngle(localUp.current, v.steer)
        for (const wheel of wheels.current) {
          _spinQ.setFromAxisAngle(_yAxis, game.wheelSpin * wheel.spin)
          if (wheel.front) wheel.bone.quaternion.copy(_steerQ).multiply(wheel.rest).multiply(_spinQ)
          else wheel.bone.quaternion.copy(wheel.rest).multiply(_spinQ)
        }

        const glowTarget = game.boosting ? 8 : 3.1
        for (const mat of glowMats.current) {
          mat.emissiveIntensity = THREE.MathUtils.damp(mat.emissiveIntensity || 1, glowTarget, 6, dt)
        }
        const boost = game.boosting ? 1 : 0
        exhaust.current.forEach((mesh) => {
          const s = 0.55 + boost * 0.9 + Math.sin(game.time * 40) * boost * 0.15
          mesh.scale.setScalar(s)
          mesh.material.opacity = 0.25 + boost * 0.65
        })
        if (tail.current) {
          tail.current.intensity = game.braking ? 7 : game.boosting ? 3.2 : 1.4
        }
        if (spotL.current) spotL.current.intensity = game.boosting ? 10 : 4.5
        if (spotR.current) spotR.current.intensity = game.boosting ? 10 : 4.5
      },
    }),
    [rigRef],
  )

  useLayoutEffect(() => {
    if (rigRef.current) rigRef.current.userData.carApi = api
  }, [api, rigRef])

  return (
    <group ref={rigRef}>
      <primitive object={cloned} />
      <spotLight ref={spotL} color="#fff2cc" angle={0.48} penumbra={0.55} distance={32} intensity={4.5} decay={2} />
      <spotLight ref={spotR} color="#fff2cc" angle={0.48} penumbra={0.55} distance={32} intensity={4.5} decay={2} />
      <pointLight ref={tail} color="#ff2a1a" intensity={1.4} distance={7} decay={2} />
      {[0, 1].map((i) => (
        <mesh
          key={i}
          ref={(el) => {
            exhaust.current[i] = el
          }}
        >
          <sphereGeometry args={[0.12, 14, 14]} />
          <meshBasicMaterial color={i === 0 ? '#ffb15a' : '#ff7a3c'} transparent opacity={0.35} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}

useGLTF.preload(MODEL_URL)
