let ctx: AudioContext | null = null
let muted = false

export function setMuted(m: boolean) {
  muted = m
}

export function unlockAudio() {
  if (typeof window === 'undefined') return
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
  } catch {
    ctx = null
  }
}

function tone(freq: number, dur: number, type: OscillatorType = 'square', vol = 0.06, delay = 0, slide = 0) {
  if (muted || !ctx) return
  const t = ctx.currentTime + delay
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t)
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur)
  gain.gain.setValueAtTime(vol, t)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  osc.connect(gain).connect(ctx.destination)
  osc.start(t)
  osc.stop(t + dur + 0.02)
}

export const sfx = {
  pickup(tier: number) {
    const base = 520 + tier * 90
    tone(base, 0.08, 'square', 0.05)
    tone(base * 1.5, 0.12, 'square', 0.05, 0.06)
    if (tier >= 3) tone(base * 2, 0.25, 'triangle', 0.06, 0.14)
  },
  click() {
    tone(1400, 0.04, 'square', 0.05)
  },
  fail() {
    tone(220, 0.25, 'sawtooth', 0.06, 0, -120)
  },
  crack() {
    ;[523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, 'triangle', 0.07, i * 0.08))
  },
  alarm() {
    tone(880, 0.18, 'sawtooth', 0.05)
    tone(660, 0.18, 'sawtooth', 0.05, 0.2)
  },
  spotted() {
    tone(990, 0.1, 'square', 0.05)
  },
  gadget() {
    tone(300, 0.2, 'triangle', 0.07, 0, 400)
  },
  bust() {
    ;[440, 349, 294, 220].forEach((f, i) => tone(f, 0.22, 'sawtooth', 0.06, i * 0.14))
  },
  escape() {
    ;[392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, 'square', 0.05, i * 0.09))
  },
}
