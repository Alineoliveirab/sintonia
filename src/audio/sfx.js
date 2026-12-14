// Sons sintetizados com Web Audio API — nenhum arquivo de áudio.

let ctx = null
let master = null
let muted = false
let noiseBuffer = null

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return null
    ctx = new AC()
    master = ctx.createGain()
    master.gain.value = muted ? 0 : 0.8
    master.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

// Chamar num gesto do usuário (toque/clique) para liberar o áudio no celular.
export function unlockAudio() {
  ac()
}

export function setMuted(m) {
  muted = m
  if (master) master.gain.setTargetAtTime(m ? 0 : 0.8, ctx.currentTime, 0.02)
}

function noise() {
  const c = ac()
  if (!noiseBuffer) {
    noiseBuffer = c.createBuffer(1, c.sampleRate * 1, c.sampleRate)
    const d = noiseBuffer.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  const src = c.createBufferSource()
  src.buffer = noiseBuffer
  return src
}

function env(gainNode, t, attack, peak, decay) {
  const g = gainNode.gain
  g.cancelScheduledValues(t)
  g.setValueAtTime(0.0001, t)
  g.exponentialRampToValueAtTime(peak, t + attack)
  g.exponentialRampToValueAtTime(0.0001, t + attack + decay)
}

function tone({ freq, type = 'sine', at = 0, dur = 0.2, peak = 0.3, attack = 0.005, slideTo }) {
  const c = ac()
  if (!c || muted) return
  const t = c.currentTime + at
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur)
  env(g, t, attack, peak, dur)
  o.connect(g).connect(master)
  o.start(t)
  o.stop(t + attack + dur + 0.05)
}

function burst({ at = 0, dur = 0.04, peak = 0.4, freq = 2500, q = 4, type = 'bandpass' }) {
  const c = ac()
  if (!c || muted) return
  const t = c.currentTime + at
  const src = noise()
  const f = c.createBiquadFilter()
  f.type = type
  f.frequency.value = freq
  f.Q.value = q
  const g = c.createGain()
  env(g, t, 0.002, peak, dur)
  src.connect(f).connect(g).connect(master)
  src.start(t, Math.random() * 0.5)
  src.stop(t + dur + 0.05)
}

// Clique da catraca enquanto a roda gira.
export function ratchetTick() {
  burst({ dur: 0.03, peak: 0.5, freq: 3200 + Math.random() * 600, q: 6 })
  tone({ freq: 1800, type: 'square', dur: 0.015, peak: 0.04 })
}

// Clique suave do ponteiro sendo arrastado.
export function pointerTick() {
  burst({ dur: 0.018, peak: 0.12, freq: 5200, q: 8 })
}

// Tampa fechando: deslize + baque metálico.
export function coverClose() {
  burst({ dur: 0.35, peak: 0.12, freq: 900, q: 0.8, type: 'lowpass' })
  tone({ freq: 140, type: 'sine', at: 0.3, dur: 0.25, peak: 0.6, slideTo: 60 })
  burst({ at: 0.3, dur: 0.08, peak: 0.5, freq: 1800, q: 3 })
  tone({ freq: 620, type: 'triangle', at: 0.31, dur: 0.18, peak: 0.08, slideTo: 590 })
}

// Tampa abrindo: trava soltando + deslize.
export function coverOpen() {
  burst({ dur: 0.05, peak: 0.45, freq: 2600, q: 5 })
  tone({ freq: 90, type: 'sine', dur: 0.12, peak: 0.35 })
  const c = ac()
  if (!c || muted) return
  const t = c.currentTime + 0.05
  const src = noise()
  const f = c.createBiquadFilter()
  f.type = 'bandpass'
  f.Q.value = 1.2
  f.frequency.setValueAtTime(400, t)
  f.frequency.exponentialRampToValueAtTime(2400, t + 0.45)
  const g = c.createGain()
  env(g, t, 0.05, 0.18, 0.45)
  src.connect(f).connect(g).connect(master)
  src.start(t)
  src.stop(t + 0.6)
}

export function buttonClick() {
  burst({ dur: 0.025, peak: 0.25, freq: 1500, q: 2 })
}

// Som conforme a pontuação.
export function scoreSound(points) {
  const notes = {
    4: [523, 659, 784, 1047, 1319],
    3: [523, 659, 784],
    2: [523, 659],
  }[points]
  if (!notes) {
    // 0 pontos: "uóóón" descendente
    tone({ freq: 220, type: 'sawtooth', dur: 0.35, peak: 0.12, slideTo: 150 })
    tone({ freq: 160, type: 'sawtooth', at: 0.32, dur: 0.6, peak: 0.12, slideTo: 90 })
    return
  }
  notes.forEach((f, i) => {
    tone({ freq: f, type: 'triangle', at: i * 0.09, dur: 0.35, peak: 0.22 })
    if (points === 4) tone({ freq: f * 2, type: 'sine', at: i * 0.09, dur: 0.25, peak: 0.06 })
  })
  if (points === 4) burst({ at: notes.length * 0.09, dur: 0.6, peak: 0.08, freq: 8000, q: 0.5, type: 'highpass' })
}

export function bonusSound(hit) {
  if (hit) tone({ freq: 880, type: 'square', dur: 0.12, peak: 0.08, at: 0.9 })
}

export function winSound() {
  ;[392, 523, 659, 784, 659, 784, 1047].forEach((f, i) =>
    tone({ freq: f, type: 'triangle', at: i * 0.13, dur: 0.4, peak: 0.22 }),
  )
}
