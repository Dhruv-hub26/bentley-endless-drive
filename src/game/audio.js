export function createAudio() {
  let ctx = null
  let master = null
  let osc = null
  let osc2 = null
  let filter = null
  let engineGain = null
  let noiseGain = null
  let noiseFilter = null
  let started = false

  function ensure() {
    if (started) {
      if (ctx?.state === 'suspended') ctx.resume()
      return
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return
    ctx = new AudioCtx()
    master = ctx.createGain()
    master.gain.value = 0.22
    master.connect(ctx.destination)

    osc = ctx.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.value = 46
    osc2 = ctx.createOscillator()
    osc2.type = 'triangle'
    osc2.frequency.value = 23
    osc2.detune.value = 7

    filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 320
    filter.Q.value = 0.7

    engineGain = ctx.createGain()
    engineGain.gain.value = 0.0001
    osc.connect(filter)
    osc2.connect(filter)
    filter.connect(engineGain)
    engineGain.connect(master)
    osc.start()
    osc2.start()

    const length = 2 * ctx.sampleRate
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1
    const noise = ctx.createBufferSource()
    noise.buffer = buffer
    noise.loop = true
    noiseFilter = ctx.createBiquadFilter()
    noiseFilter.type = 'bandpass'
    noiseFilter.frequency.value = 1100
    noiseFilter.Q.value = 0.85
    noiseGain = ctx.createGain()
    noiseGain.gain.value = 0
    noise.connect(noiseFilter)
    noiseFilter.connect(noiseGain)
    noiseGain.connect(master)
    noise.start()
    started = true
  }

  function update(state) {
    if (!started || !ctx) return
    const now = ctx.currentTime
    master.gain.setTargetAtTime(state.muted ? 0 : 0.24, now, 0.05)
    const kmh = Math.abs(state.speed) * 3.6
    const pitch = 42 + kmh * 0.62 + (state.boosting ? 42 : 0) + (state.braking ? -8 : 0)
    osc.frequency.setTargetAtTime(Math.max(28, pitch), now, 0.06)
    osc2.frequency.setTargetAtTime(Math.max(18, pitch * 0.5), now, 0.06)
    filter.frequency.setTargetAtTime(260 + kmh * 7.5 + (state.boosting ? 700 : 0), now, 0.08)
    const loud = state.over ? 0.04 : 0.18 + Math.min(0.42, kmh / 280) + (state.boosting ? 0.12 : 0)
    engineGain.gain.setTargetAtTime(loud, now, 0.05)
    const slip = Math.min(
      1,
      Math.abs(state.steer) * Math.min(1, kmh / 70) * (state.boosting ? 1.35 : 0.85) +
        (state.braking && kmh > 35 ? 0.55 : 0),
    )
    noiseGain.gain.setTargetAtTime(slip * (state.boosting ? 0.42 : 0.28), now, 0.07)
    noiseFilter.frequency.setTargetAtTime(state.boosting ? 1900 : 980, now, 0.08)
  }

  function hit() {
    if (!started || !ctx) return
    const now = ctx.currentTime
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = 'square'
    o.frequency.setValueAtTime(140, now)
    o.frequency.exponentialRampToValueAtTime(48, now + 0.22)
    g.gain.setValueAtTime(0.0001, now)
    g.gain.exponentialRampToValueAtTime(0.35, now + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28)
    o.connect(g)
    g.connect(master)
    o.start(now)
    o.stop(now + 0.3)
  }

  return { ensure, update, hit }
}
