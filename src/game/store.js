import * as THREE from 'three'

export const CAR_LIMIT = 6.5
export const LANE_X = [-16 / 3, 0, 16 / 3]

export const keys = {
  forward: false,
  back: false,
  left: false,
  right: false,
  nitro: false,
}

export const game = {
  speed: 0,
  x: 0,
  steer: 0,
  distance: 0,
  nitro: 1,
  boosting: false,
  braking: false,
  hits: 0,
  invuln: 0,
  flash: 0,
  shake: 0,
  muted: false,
  view: 'chase',
  over: false,
  driven: false,
  accel: 0,
  time: 0,
  wheelSpin: 0,
  carHalfWidth: 1.05,
  carHalfLength: 2.3,
  wheelRadius: 0.38,
  input: { f: false, b: false, l: false, r: false, n: false },
}

const listeners = new Set()
const resetters = new Set()

let emitAcc = 0

export function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function emit() {
  listeners.forEach((fn) => fn())
}

export function onReset(fn) {
  resetters.add(fn)
  return () => resetters.delete(fn)
}

export function resetGame() {
  game.speed = 0
  game.x = 0
  game.steer = 0
  game.distance = 0
  game.nitro = 1
  game.boosting = false
  game.braking = false
  game.hits = 0
  game.invuln = 0
  game.flash = 0
  game.shake = 0
  game.over = false
  game.driven = false
  game.accel = 0
  game.wheelSpin = 0
  resetters.forEach((fn) => fn())
  emit()
}

export function registerHit(obstacleX) {
  if (game.invuln > 0 || game.over) return false
  game.hits += 1
  game.speed *= 0.42
  game.shake = 1
  game.flash = 1
  game.invuln = 1.75
  const dir = Math.sign(game.x - obstacleX) || (Math.random() > 0.5 ? 1 : -1)
  game.x = THREE.MathUtils.clamp(game.x + dir * 0.85, -CAR_LIMIT, CAR_LIMIT)
  if (game.hits >= 3) game.over = true
  return true
}

export function step(dt) {
  game.time += dt
  game.invuln = Math.max(0, game.invuln - dt)
  game.flash = Math.max(0, game.flash - dt * 1.35)
  game.shake = Math.max(0, game.shake - dt * 1.25)
  game.input.f = keys.forward
  game.input.b = keys.back
  game.input.l = keys.left
  game.input.r = keys.right
  game.input.n = keys.nitro

  if (game.over) {
    const prev = game.speed
    game.speed += (0 - game.speed) * Math.min(1, dt * 1.8)
    game.accel = (game.speed - prev) / dt
    game.boosting = false
    game.braking = false
    game.wheelSpin += (game.speed / (game.wheelRadius || 0.38)) * dt
    emitAcc += dt
    if (emitAcc > 0.08) {
      emitAcc = 0
      emit()
    }
    return
  }

  const prevSpeed = game.speed
  const wantBoost = keys.nitro && game.nitro > 0.02 && game.speed > 1.5
  game.boosting = wantBoost
  if (wantBoost) game.nitro = Math.max(0, game.nitro - dt * 0.28)
  else game.nitro = Math.min(1, game.nitro + dt * 0.13)

  const maxFwd = (game.boosting ? 240 : 180) / 3.6
  const maxRev = 32 / 3.6

  if (keys.forward) {
    const ratio = THREE.MathUtils.clamp(1 - Math.max(game.speed, 0) / maxFwd, 0, 1)
    game.speed += (7.5 + 18 * ratio) * (game.boosting ? 1.28 : 1) * dt
  }

  game.braking = keys.back && game.speed > 1
  if (keys.back) {
    if (game.speed > 0) game.speed -= 28 * dt
    else game.speed -= 10 * dt
  }

  if (!keys.forward && !keys.back) {
    const drag = (1.15 + Math.abs(game.speed) * 0.28) * dt
    if (Math.abs(game.speed) <= drag) game.speed = 0
    else game.speed -= Math.sign(game.speed) * drag
  } else if (keys.forward && game.speed > 0) {
    game.speed -= game.speed * game.speed * 0.0022 * dt
  }

  if (game.speed > maxFwd) game.speed = Math.max(maxFwd, game.speed - 14 * dt)
  game.speed = THREE.MathUtils.clamp(game.speed, -maxRev, maxFwd + 0.01)

  const input = (keys.right ? 1 : 0) - (keys.left ? 1 : 0)
  game.steer = THREE.MathUtils.damp(game.steer, input, 8, dt)
  const grip = Math.min(1, Math.abs(game.speed) / 6.5)
  const speedBleed = 1 - Math.min(0.42, (Math.abs(game.speed) / maxFwd) * 0.42)
  const turn = (game.boosting ? 14.2 : 9.4) * (0.58 + 0.42 * speedBleed)
  game.x += game.steer * turn * grip * dt
  game.x = THREE.MathUtils.clamp(game.x, -CAR_LIMIT, CAR_LIMIT)

  if (game.speed > 0.4) {
    game.distance += game.speed * dt
    game.driven = true
  }

  game.accel = (game.speed - prevSpeed) / dt
  const radius = 0.38
  game.wheelSpin = (game.wheelSpin + (game.speed / (game.wheelRadius || radius)) * dt) % (Math.PI * 2)

  emitAcc += dt
  if (emitAcc > 0.066) {
    emitAcc = 0
    emit()
  }
}

const CODE_MAP = {
  KeyW: 'forward',
  ArrowUp: 'forward',
  KeyS: 'back',
  ArrowDown: 'back',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  Space: 'nitro',
}

export function bindInput() {
  const down = (e) => {
    const control = CODE_MAP[e.code]
    if (control || e.code === 'Space') e.preventDefault()
    if (e.repeat) return
    if (control) {
      keys[control] = true
      emit()
    }
    if (e.code === 'KeyC') {
      game.view = game.view === 'chase' ? 'hood' : 'chase'
      emit()
    }
    if (e.code === 'KeyM') {
      game.muted = !game.muted
      emit()
    }
    if ((e.code === 'Enter' || e.code === 'KeyR') && game.over) resetGame()
  }
  const up = (e) => {
    const control = CODE_MAP[e.code]
    if (control) {
      keys[control] = false
      emit()
    }
  }
  const blur = () => {
    keys.forward = false
    keys.back = false
    keys.left = false
    keys.right = false
    keys.nitro = false
    emit()
  }
  window.addEventListener('keydown', down)
  window.addEventListener('keyup', up)
  window.addEventListener('blur', blur)
  return () => {
    window.removeEventListener('keydown', down)
    window.removeEventListener('keyup', up)
    window.removeEventListener('blur', blur)
  }
}
