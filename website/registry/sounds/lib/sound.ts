// designlang sound: the small kit every sound in the library shares.
// Written for the library; no third-party code, no audio files.
//
// Every sound is made the moment it plays, with the Web Audio API, from a
// short recipe: a few oscillators, a little filtered noise, an envelope on
// each. That is why a sound here weighs a few hundred bytes, can be pitched,
// brightened and given room without a new recording, and sounds the same on
// the page where you chose it and in your app.
//
// What it holds:
//   play            plays a sound now (call it from a click, a key or a tap)
//   render          renders a sound to an AudioBuffer, off screen (waveforms,
//                   downloads, tests)
//   toWav           an AudioBuffer as a .wav file
//   unlockOnFirstGesture
//                   readies audio on the first press anywhere on the page
//   soundOn, setSoundOn, onSoundChange
//                   the person's own switch for interface sound, kept in
//                   localStorage; play() is silent while it is off
//   tone, fm, bell, noise, strike
//                   the parts a recipe is made of
//
// Each play goes through the same chain: the recipe, the low body (depth), a
// tilt that makes it darker or brighter (tone), its level (volume), and a
// send to one small room (space). Everything then meets a soft ceiling, so
// two sounds at once never clip.

export type Params = {
  /** 0 to 1. How loud, before the person's own volume. */
  volume: number
  /** Semitones up or down. */
  pitch: number
  /** 0 is dark and soft, 0.5 as designed, 1 bright. */
  tone: number
  /** 0 is thin, 0.5 as designed, 1 a deep, heavy body. */
  depth: number
  /** 0 is dry, 1 a lot of room. */
  space: number
  [extra: string]: number
}

export type Options = Partial<Params> & {
  /** How far each play may wander in pitch, in semitones, so a sound heard
   * many times does not tire the ear. 0 plays it the same every time. */
  vary?: number
}

export type Voice = {
  ctx: BaseAudioContext
  /** Where a recipe connects its parts. */
  out: AudioNode
  /** When the sound starts, on the context's clock. */
  t: number
  p: Params
  /** A frequency moved by the sound's pitch (and this play's small wander). */
  f: (hz: number) => number
  /** 0 to 1. Seeded, so a rendered sound is the same every time. */
  rand: () => number
}

export type Sound = {
  name: string
  /** Seconds the recipe sounds for, not counting the room's tail. */
  length: number
  defaults?: Partial<Params>
  /** Default wander in semitones; 0.12 when left out. */
  vary?: number
  /** A trim that brings every sound in the library to the same loudness. */
  level?: number
  render: (v: Voice) => void
}

const BASE: Params = { volume: 0.7, pitch: 0, tone: 0.5, depth: 0.5, space: 0.15 }
const FLOOR = 0.0001

// ---------------------------------------------------------------------------
// The person's switch. Interface sound should always be something a person
// can turn off; this is the one place that remembers it.

const KEY = "designlang-sound"
const canUseDom = typeof window !== "undefined"
const listeners = new Set<(on: boolean) => void>()

export function soundOn(): boolean {
  if (!canUseDom) return false
  try { return localStorage.getItem(KEY) !== "off" } catch { return true }
}

export function setSoundOn(on: boolean) {
  try { localStorage.setItem(KEY, on ? "on" : "off") } catch { /* private mode */ }
  listeners.forEach((fn) => fn(on))
}

export function onSoundChange(fn: (on: boolean) => void): () => void {
  listeners.add(fn)
  const fromOtherTab = (e: StorageEvent) => { if (e.key === KEY) fn(e.newValue !== "off") }
  if (canUseDom) window.addEventListener("storage", fromOtherTab)
  return () => { listeners.delete(fn); if (canUseDom) window.removeEventListener("storage", fromOtherTab) }
}

// ---------------------------------------------------------------------------
// Small helpers.

function seeded(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const panned = (ctx: BaseAudioContext, node: AudioNode, pan: number, out: AudioNode) => {
  if (!pan) { node.connect(out); return }
  const p = ctx.createStereoPanner()
  p.pan.value = Math.max(-1, Math.min(1, pan))
  node.connect(p).connect(out)
}

/** Up from silence in `attack`, then down to silence over `decay`. */
function envelope(param: AudioParam, t: number, peak: number, attack: number, decay: number, hold = 0) {
  param.setValueAtTime(FLOOR, t)
  param.linearRampToValueAtTime(peak, t + Math.max(0.0005, attack))
  if (hold) param.setValueAtTime(peak, t + attack + hold)
  param.exponentialRampToValueAtTime(FLOOR, t + attack + hold + Math.max(0.002, decay))
}

// ---------------------------------------------------------------------------
// The parts a recipe is made of. Times are seconds after the sound starts,
// frequencies are as designed (the voice applies the pitch).

export type ToneOptions = {
  freq: number
  type?: OscillatorType
  /** Glide to this frequency over `glide` seconds. */
  to?: number
  glide?: number
  at?: number
  attack?: number
  hold?: number
  decay: number
  gain?: number
  pan?: number
  /** Two copies, this many cents apart, one each side: width and shimmer. */
  width?: number
  /** A lowpass on this part only. */
  cutoff?: number
}

export function tone(v: Voice, o: ToneOptions) {
  const { ctx } = v
  const t = v.t + (o.at || 0)
  const attack = o.attack ?? 0.002
  const end = t + attack + (o.hold || 0) + o.decay + 0.03
  const copies = o.width ? [[-o.width / 2, -0.55], [o.width / 2, 0.55]] : [[0, 0]]
  for (const [cents, side] of copies) {
    const osc = ctx.createOscillator()
    osc.type = o.type || "sine"
    osc.frequency.setValueAtTime(v.f(o.freq), t)
    if (o.to) osc.frequency.exponentialRampToValueAtTime(v.f(o.to), t + (o.glide ?? o.decay))
    osc.detune.value = cents
    const g = ctx.createGain()
    envelope(g.gain, t, (o.gain ?? 0.4) / copies.length ** 0.5, attack, o.decay, o.hold)
    let node: AudioNode = osc.connect(g)
    if (o.cutoff) {
      const lp = ctx.createBiquadFilter()
      lp.type = "lowpass"
      lp.frequency.value = o.cutoff
      lp.Q.value = 0.5
      node = node.connect(lp)
    }
    panned(ctx, node, (o.pan || 0) + side, v.out)
    osc.start(t)
    osc.stop(end)
  }
}

export type FmOptions = {
  freq: number
  /** Modulator frequency as a multiple of the carrier. Whole numbers are warm, others metallic. */
  ratio: number
  /** How hard the modulator pushes, at the start. */
  index: number
  /** Seconds for the index to fall away: the brightness of a strike fading first. */
  indexDecay?: number
  at?: number
  attack?: number
  decay: number
  gain?: number
  pan?: number
  type?: OscillatorType
}

export function fm(v: Voice, o: FmOptions) {
  const { ctx } = v
  const t = v.t + (o.at || 0)
  const attack = o.attack ?? 0.002
  const carrierHz = v.f(o.freq)
  const car = ctx.createOscillator()
  car.type = o.type || "sine"
  car.frequency.value = carrierHz
  const mod = ctx.createOscillator()
  mod.frequency.value = carrierHz * o.ratio
  const depth = ctx.createGain()
  depth.gain.setValueAtTime(carrierHz * o.index, t)
  depth.gain.exponentialRampToValueAtTime(Math.max(1, carrierHz * o.index * 0.02), t + (o.indexDecay ?? o.decay * 0.4))
  mod.connect(depth).connect(car.frequency)
  const g = ctx.createGain()
  envelope(g.gain, t, o.gain ?? 0.35, attack, o.decay)
  panned(ctx, car.connect(g), o.pan || 0, v.out)
  const end = t + attack + o.decay + 0.03
  car.start(t); mod.start(t)
  car.stop(end); mod.stop(end)
}

export type BellOptions = {
  freq: number
  /** [ratio to the fundamental, level, decay as a multiple of `decay`]. */
  partials?: [number, number, number][]
  at?: number
  attack?: number
  decay: number
  gain?: number
  pan?: number
  /** Cents between the two sides of each partial. */
  width?: number
}

// A struck glass or small metal bar: partials that are not whole multiples,
// the high ones dying first. These ratios are a free bar's (1, 2.76, 5.40, 8.93).
const BAR: [number, number, number][] = [[1, 1, 1], [2.76, 0.42, 0.55], [5.4, 0.2, 0.3], [8.93, 0.09, 0.18]]

export function bell(v: Voice, o: BellOptions) {
  for (const [ratio, level, life] of o.partials || BAR) {
    if (o.freq * ratio > 16000) continue
    tone(v, { freq: o.freq * ratio, at: o.at, attack: o.attack ?? 0.0015, decay: o.decay * life, gain: (o.gain ?? 0.3) * level, pan: o.pan, width: o.width })
  }
}

export type NoiseOptions = {
  at?: number
  attack?: number
  hold?: number
  decay: number
  gain?: number
  /** The filter the noise goes through. */
  type?: BiquadFilterType
  freq?: number
  /** Sweep the filter to this frequency over the noise's life. */
  to?: number
  q?: number
  pan?: number
  /** Move from `pan` to this over the noise's life. */
  panTo?: number
}

const noiseCache = new WeakMap<BaseAudioContext, AudioBuffer>()
function noiseBuffer(ctx: BaseAudioContext) {
  let buf = noiseCache.get(ctx)
  if (buf) return buf
  buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const data = buf.getChannelData(0)
  const r = seeded(7)
  for (let i = 0; i < data.length; i++) data[i] = r() * 2 - 1
  noiseCache.set(ctx, buf)
  return buf
}

export function noise(v: Voice, o: NoiseOptions) {
  const { ctx } = v
  const t = v.t + (o.at || 0)
  const attack = o.attack ?? 0.001
  const life = attack + (o.hold || 0) + o.decay
  const src = ctx.createBufferSource()
  src.buffer = noiseBuffer(ctx)
  src.loop = true
  const filter = ctx.createBiquadFilter()
  filter.type = o.type || "bandpass"
  filter.frequency.setValueAtTime(Math.min(18000, v.f(o.freq ?? 3000)), t)
  if (o.to) filter.frequency.exponentialRampToValueAtTime(Math.min(18000, v.f(o.to)), t + life)
  filter.Q.value = o.q ?? 1
  const g = ctx.createGain()
  envelope(g.gain, t, o.gain ?? 0.3, attack, o.decay, o.hold)
  const node = src.connect(filter).connect(g)
  if (o.panTo !== undefined) {
    const p = ctx.createStereoPanner()
    p.pan.setValueAtTime(o.pan || 0, t)
    p.pan.linearRampToValueAtTime(o.panTo, t + life)
    node.connect(p).connect(v.out)
  } else panned(ctx, node, o.pan || 0, v.out)
  src.start(t, v.rand() * 0.5)
  src.stop(t + life + 0.03)
}


// A struck thing: a switch, a key, a wooden block, a glass, a bowl. Modal
// synthesis: a strike excites a bank of tuned resonances, each ringing and
// dying at its own rate, the way a real object does. Under it, an optional
// low thud that falls in pitch and a body note (the depth), given a few
// harmonics so a laptop speaker that cannot play 60Hz still lets you feel it.
// Then a soft clip that adds weight, not harshness. The switch material and
// the double strike behind Clack are adapted from Anixxi's switch clack (same
// author). Rendered sample by sample into a stereo buffer once per setting,
// then replayed.
//
// A material is its resonances: [ratio to `freq`, seconds to fall to about a
// third, level]. The ratios are measured shapes (a free bar, a marimba bar
// tuned to the fourth partial, a kalimba tine, a singing bowl), the rest
// chosen by ear for each.

export type Material = "switch" | "wood" | "stone" | "ceramic" | "felt" | "metal" | "glass" | "bar" | "vibe" | "tine" | "bowl"
type Mode = [number, number, number]

export const MATERIALS: Record<Material, { freq: number; modes: Mode[]; hardness: number }> = {
  switch: { freq: 260, hardness: 1, modes: [[1, 0.007, 0.3], [3.77, 0.0035, 0.5], [8.85, 0.0018, 0.55], [16.15, 0.0011, 0.45], [29.23, 0.0006, 0.35]] },
  wood: { freq: 380, hardness: 0.75, modes: [[1, 0.03, 1], [2.57, 0.014, 0.5], [4.2, 0.007, 0.3], [6.1, 0.004, 0.18], [8.4, 0.0025, 0.1]] },
  stone: { freq: 560, hardness: 0.95, modes: [[1, 0.012, 1], [1.9, 0.008, 0.7], [3.1, 0.005, 0.5], [4.4, 0.003, 0.35], [6.2, 0.002, 0.2]] },
  ceramic: { freq: 880, hardness: 0.9, modes: [[1, 0.06, 1], [2.3, 0.035, 0.45], [3.9, 0.02, 0.28], [5.8, 0.012, 0.16]] },
  felt: { freq: 170, hardness: 0.15, modes: [[1, 0.02, 1], [2.1, 0.008, 0.35], [3.4, 0.004, 0.15]] },
  metal: { freq: 700, hardness: 0.9, modes: [[1, 0.25, 1], [2.76, 0.14, 0.5], [5.4, 0.07, 0.28], [8.93, 0.04, 0.15], [13.3, 0.02, 0.08]] },
  glass: { freq: 1300, hardness: 0.7, modes: [[1, 0.5, 1], [2.32, 0.25, 0.35], [4.25, 0.12, 0.15], [6.63, 0.06, 0.07]] },
  bar: { freq: 523.25, hardness: 0.45, modes: [[1, 0.35, 1], [3.93, 0.06, 0.22], [9.2, 0.015, 0.06]] },
  vibe: { freq: 523.25, hardness: 0.4, modes: [[1, 1.1, 1], [4, 0.28, 0.25], [10, 0.07, 0.06]] },
  tine: { freq: 523.25, hardness: 0.55, modes: [[1, 0.6, 1], [6.27, 0.08, 0.16], [17.55, 0.02, 0.05]] },
  bowl: { freq: 392, hardness: 0.25, modes: [[1, 1.4, 1], [2.71, 0.9, 0.45], [5.15, 0.5, 0.22], [8.16, 0.3, 0.1]] },
}

export type StrikeOptions = {
  at?: number
  /** What is struck. "switch" when left out. */
  material?: Material
  /** The material's lowest resonance, in Hz. Each material has its own default. */
  freq?: number
  /** Every frequency times this: above 1 smaller and harder, below 1 bigger. */
  shift?: number
  /** Your own resonances, in place of the material's: [ratio to freq, seconds, level]. */
  modes?: Mode[]
  /** Longer or shorter ring than the material's own: 2 rings twice as long. */
  ring?: number
  /** 0 a soft felt mallet (warm), 1 a hard tip (crisp). Each material has its own default. */
  hardness?: number
  /** A small tick 2ms before the strike: a lever letting go. */
  pre?: boolean
  /** The low thud, in Hz (it starts higher and falls). 0 for none. */
  thud?: number
  thudDecay?: number
  thudGain?: number
  /** The body note under the thud, in Hz. 0 for none. */
  body?: number
  bodyDecay?: number
  bodyGain?: number
  /** A hollow under the surface (a box, a casing): [Hz, seconds, level]. */
  chamber?: Mode
  /** Cents between the left and right copies of each resonance: width, and the slow beating of a bowl. */
  spread?: number
  /** How hard the soft clip leans in: more is heavier. */
  weight?: number
  gain?: number
  pan?: number
  /** A different seed is a slightly different strike. */
  seed?: number
}

type Strike = Required<Omit<StrikeOptions, "at" | "gain" | "pan" | "material" | "chamber">> & { chamber: Mode | null }

function resolveStrike(o: StrikeOptions): Strike {
  const m = MATERIALS[o.material || "switch"]
  return {
    freq: o.freq ?? m.freq, shift: o.shift ?? 1, modes: o.modes || m.modes, ring: o.ring ?? 1, hardness: o.hardness ?? m.hardness,
    pre: o.pre ?? false, thud: o.thud ?? 0, thudDecay: o.thudDecay ?? 0.032, thudGain: o.thudGain ?? 0.9,
    body: o.body ?? 0, bodyDecay: o.bodyDecay ?? 0.016, bodyGain: o.bodyGain ?? 0.4, chamber: o.chamber || null,
    spread: o.spread ?? 0, weight: o.weight ?? 1.6, seed: o.seed ?? 3,
  }
}

function renderStrike(sr: number, o: Strike, ratio: number) {
  const modes: Mode[] = [...o.modes.map(([r, tau, g]): Mode => [r * o.freq, tau * o.ring, g]), ...(o.chamber ? [[o.chamber[0], o.chamber[1], o.chamber[2] * 1.5] as Mode] : [])]
  const longest = Math.max(0.03, ...modes.map((x) => x[1]), o.thud ? o.thudDecay : 0, o.body ? o.bodyDecay : 0)
  const n = Math.round(Math.min(3, Math.max(0.12, longest * 6.5)) * sr)
  const L = new Float32Array(n)
  const R = new Float32Array(n)
  const seed = seeded(o.seed)
  const rnd = () => seed() * 2 - 1
  const shift = o.shift * ratio
  // The strike: a hard tip is one impulse and a fraction of a millisecond of
  // bright noise; a soft mallet is a longer, rounder push with almost none.
  const exciter = (g: number) => {
    const h = Math.max(0, Math.min(1, o.hardness))
    const len = Math.max(1, Math.round((0.00015 + (1 - h) * 0.0035) * sr))
    const ex: number[] = []
    for (let i = 0; i < len; i++) ex.push(Math.sin((Math.PI * (i + 0.5)) / len) * (h > 0.85 && i === 0 ? 1 : 1 / Math.sqrt(len)))
    let prev = 0
    const tail = Math.round(0.001 * sr)
    for (let i = 0; i < tail; i++) {
      const x = rnd()
      const v = (x - 0.95 * prev) * Math.exp(-i / (0.0003 * sr)) * 0.7 * h * h
      prev = x
      ex[i] = (ex[i] ?? 0) + v
    }
    return ex.map((x) => x * g)
  }
  const ring = (start: number, ex: number[]) => {
    for (const [hz0, tau, level] of modes) {
      for (const [out, side] of [[L, -1], [R, 1]] as const) {
        const hz = hz0 * shift * 2 ** ((side * o.spread) / 2400)
        if (hz > sr * 0.45 || hz < 20) continue
        const r = Math.exp(-1 / (tau * sr))
        const w = (2 * Math.PI * hz) / sr
        const a1 = 2 * r * Math.cos(w)
        const a2 = -r * r
        // Each resonance is brought to the same height before its level, so
        // a soft mallet changes the colour, not just the loudness.
        const ys = new Float32Array(n - start)
        let y1 = 0
        let y2 = 0
        let peak = 1e-9
        for (let i = 0; i < ys.length; i++) {
          const y = (ex[i] ?? 0) + a1 * y1 + a2 * y2
          ys[i] = y
          y2 = y1
          y1 = y
          const a = Math.abs(y)
          if (a > peak) peak = a
        }
        const soft = 1 - (1 - o.hardness) * Math.min(1, hz / 6000)
        for (let i = 0; i < ys.length; i++) out[start + i] += (ys[i] / peak) * level * soft
      }
    }
  }
  const lead = o.pre ? Math.round(0.0022 * sr) : 0
  if (o.pre) ring(0, exciter(0.28))
  ring(lead, exciter(1))
  // Thud and body. A laptop speaker plays almost nothing below 200Hz, so a
  // pure 60Hz sine would be felt on headphones and lost everywhere else. Each
  // is built from its fundamental plus a falling ladder of harmonics, the
  // higher ones dying sooner: the ear hears the missing low note from them
  // (the way a phone speaker still gives you a bass line), and on good
  // speakers the fundamental is there as well.
  const LADDER = [1, 0.55, 0.42, 0.32, 0.24, 0.17, 0.11]
  let phT = 0
  let phB = 0
  for (let i = 0; i + lead < n; i++) {
    const t = i / sr
    const att = Math.min(1, t / 0.0004)
    let low = 0
    if (o.thud) {
      phT += (2 * Math.PI * (o.thud + o.thud * 0.45 * Math.exp(-t / 0.004)) * ratio) / sr
      let x = 0
      for (let h = 0; h < LADDER.length; h++) x += Math.sin((h + 1) * phT) * LADDER[h] * Math.exp((-t * Math.sqrt(h + 1)) / o.thudDecay)
      low += x * o.thudGain * 0.62
    }
    if (o.body) {
      phB += (2 * Math.PI * o.body * ratio) / sr
      let x = 0
      for (let h = 0; h < 4; h++) x += Math.sin((h + 1) * phB) * LADDER[h] * Math.exp((-t * Math.sqrt(h + 1)) / o.bodyDecay)
      low += x * o.bodyGain * 0.62
    }
    if (!low) continue
    const v = (Math.tanh(1.8 * low) / Math.tanh(1.8)) * att
    L[lead + i] += v
    R[lead + i] += v
  }
  let peak = 1e-9
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]))
  const k = Math.tanh(o.weight)
  for (let i = 0; i < n; i++) {
    L[i] = Math.tanh((o.weight * L[i]) / peak) / k
    R[i] = Math.tanh((o.weight * R[i]) / peak) / k
  }
  return [L, R]
}

const strikes = new WeakMap<BaseAudioContext, Map<string, AudioBuffer>>()

export function strike(v: Voice, opts: StrikeOptions = {}) {
  const { ctx } = v
  const o = resolveStrike(opts)
  const ratio = v.f(1000) / 1000
  const key = `${JSON.stringify(o)}|${ratio.toFixed(4)}`
  let cache = strikes.get(ctx)
  if (!cache) { cache = new Map(); strikes.set(ctx, cache) }
  let buf = cache.get(key)
  if (!buf) {
    const [l, r] = renderStrike(ctx.sampleRate, o, ratio)
    buf = ctx.createBuffer(2, l.length, ctx.sampleRate)
    buf.getChannelData(0).set(l)
    buf.getChannelData(1).set(r)
    if (cache.size > 96) cache.clear()
    cache.set(key, buf)
  }
  const src = ctx.createBufferSource()
  src.buffer = buf
  const g = ctx.createGain()
  g.gain.value = opts.gain ?? 0.5
  panned(ctx, src.connect(g), opts.pan || 0, v.out)
  src.start(v.t + (opts.at || 0))
}

// ---------------------------------------------------------------------------
// The room and the ceiling: one of each per audio context.

type Bus = { input: AudioNode; room: AudioNode }
const buses = new WeakMap<BaseAudioContext, Bus>()

// A small, dense, dark room, like a studio booth lined with fabric: a dozen
// early reflections in the first 40ms, then a tail that falls 60dB in about
// 0.7s and loses its highs as it goes. It gives a sound a place to sit
// without a wash. Made, not recorded.
function roomImpulse(ctx: BaseAudioContext) {
  const sr = ctx.sampleRate
  const len = Math.floor(sr * 0.9)
  const ir = ctx.createBuffer(2, len, sr)
  const pre = Math.floor(sr * 0.004)
  const taps = [0.0047, 0.0071, 0.0093, 0.0128, 0.0151, 0.0187, 0.0219, 0.0253, 0.0291, 0.0333, 0.0371, 0.0412]
  for (let ch = 0; ch < 2; ch++) {
    const r = seeded(11 + ch * 31)
    const d = ir.getChannelData(ch)
    let low = 0
    for (let i = pre; i < len; i++) {
      const s = (i - pre) / sr
      const damp = 0.7 - 0.55 * Math.min(1, s / 0.5)
      low += damp * ((r() * 2 - 1) - low)
      d[i] = low * Math.exp(-s / 0.1) * Math.min(1, s / 0.012) * 0.8
    }
    taps.forEach((at, k) => { const i = Math.floor(sr * (at + ch * 0.0017)); if (i < len) d[i] += (k % 3 ? -1 : 1) * 0.42 * Math.exp(-k * 0.16) })
  }
  return ir
}

// Below 0.6 a sample passes untouched; above it, it bends toward 1 and never past.
function ceilingCurve() {
  const n = 2048
  const c = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1
    const a = Math.abs(x)
    c[i] = Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.4 * Math.tanh((a - 0.6) / 0.4))
  }
  return c
}

function busFor(ctx: BaseAudioContext): Bus {
  let bus = buses.get(ctx)
  if (bus) return bus
  const input = ctx.createGain()
  // Nothing under 40Hz: laptop and phone speakers cannot play it, and it only eats headroom.
  const floor = ctx.createBiquadFilter()
  floor.type = "highpass"
  floor.frequency.value = 40
  floor.Q.value = 0.7
  // No DynamicsCompressor: a fresh one starts clamped and lets go over its
  // release time, which swallowed the attack of the first sound a page played
  // (and of every offline render). The soft ceiling below is enough: sounds are
  // levelled to peak well under it, and two at once round off instead of clip.
  const ceiling = ctx.createWaveShaper()
  ceiling.curve = ceilingCurve()
  ceiling.oversample = "2x"
  const out = ctx.createGain()
  out.gain.value = 0.92
  input.connect(floor).connect(ceiling).connect(out).connect(ctx.destination)
  // The room hears a darker copy, so the tail never hisses.
  const dark = ctx.createBiquadFilter()
  dark.type = "lowpass"
  dark.frequency.value = 3500
  dark.Q.value = 0.5
  const conv = ctx.createConvolver()
  conv.buffer = roomImpulse(ctx)
  dark.connect(conv).connect(input)
  bus = { input, room: dark }
  buses.set(ctx, bus)
  return bus
}

// ---------------------------------------------------------------------------
// One play: the recipe, then tone, volume and room.

function schedule(ctx: BaseAudioContext, sound: Sound, opts: Options, t: number, rand: () => number) {
  const p: Params = { ...BASE, ...sound.defaults, ...stripUndefined(opts) } as Params
  const vary = opts.vary ?? sound.vary ?? 0.12
  const wander = vary ? (rand() * 2 - 1) * vary : 0
  const ratio = 2 ** ((p.pitch + wander) / 12)
  const bus = busFor(ctx)
  const input = ctx.createGain()
  // Depth: the low body, from thin to heavy, around 160Hz and the low mids.
  const deep = ctx.createBiquadFilter()
  deep.type = "lowshelf"
  deep.frequency.value = 160
  deep.gain.value = (p.depth - 0.5) * 18
  const mids = ctx.createBiquadFilter()
  mids.type = "peaking"
  mids.frequency.value = 320
  mids.Q.value = 0.9
  mids.gain.value = (p.depth - 0.5) * 6
  const low = ctx.createBiquadFilter()
  low.type = "lowshelf"
  low.frequency.value = 220
  low.gain.value = (0.5 - p.tone) * 6
  const high = ctx.createBiquadFilter()
  high.type = "highshelf"
  high.frequency.value = 3200
  high.gain.value = (p.tone - 0.5) * 20
  const amp = ctx.createGain()
  amp.gain.value = Math.max(0, Math.min(1, p.volume)) * (sound.level ?? 1) * (vary ? 10 ** (((rand() * 2 - 1) * 0.8) / 20) : 1)
  input.connect(deep).connect(mids).connect(low).connect(high).connect(amp)
  amp.connect(bus.input)
  const send = ctx.createGain()
  send.gain.value = Math.max(0, Math.min(1, p.space)) * 0.7
  amp.connect(send).connect(bus.room)
  sound.render({ ctx, out: input, t, p, f: (hz) => hz * ratio, rand })
  return t + sound.length + 0.05
}

function stripUndefined(o: Options) {
  const out: Record<string, number> = {}
  for (const [k, v] of Object.entries(o)) if (typeof v === "number" && Number.isFinite(v) && k !== "vary") out[k] = v
  return out
}

// ---------------------------------------------------------------------------
// Playing out loud.

let shared: AudioContext | null = null
const lastPlayed = new WeakMap<Sound, number>()
let voices = 0
let idle: ReturnType<typeof setTimeout> | undefined

// A second after the last sound has rung out, audio is suspended, so a quiet
// page costs no battery. The next play() wakes it.
function restLater() {
  clearTimeout(idle)
  idle = setTimeout(() => { if (!voices && shared?.state === "running") shared.suspend().catch(() => {}) }, 1000)
}

function context(): AudioContext | null {
  if (!canUseDom) return null
  if (shared) return shared
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AC) return null
  shared = new AC({ latencyHint: "interactive" })
  return shared
}

/**
 * Plays a sound now. Call it from a click, a key press or a tap: browsers
 * keep audio silent until the person has done one of those on the page.
 * Silent while the person's switch is off, while the tab is hidden, and for a
 * repeat of the same sound within 25ms.
 */
export function play(sound: Sound, opts: Options = {}) {
  if (!soundOn() || (canUseDom && document.hidden)) return
  const ctx = context()
  if (!ctx) return
  if (ctx.state !== "running") ctx.resume().catch(() => {})
  const now = ctx.currentTime
  if (now - (lastPlayed.get(sound) ?? -1) < 0.025 || voices >= 16) return
  lastPlayed.set(sound, now)
  voices += 1
  clearTimeout(idle)
  const ends = schedule(ctx, sound, opts, now + 0.004, Math.random)
  setTimeout(() => { voices -= 1; if (!voices) restLater() }, (ends - now) * 1000 + 50)
}

/** Readies audio on the person's first press anywhere, so the first sound is not late. */
export function unlockOnFirstGesture() {
  if (!canUseDom) return
  const go = () => {
    const ctx = context()
    window.removeEventListener("pointerdown", go, true)
    window.removeEventListener("keydown", go, true)
    if (!ctx) return
    // Safari wakes fully only once something has played: one silent sample.
    const src = ctx.createBufferSource()
    src.buffer = ctx.createBuffer(1, 1, ctx.sampleRate)
    src.connect(ctx.destination)
    src.start()
    ctx.resume().then(restLater).catch(() => {})
  }
  window.addEventListener("pointerdown", go, true)
  window.addEventListener("keydown", go, true)
}

// ---------------------------------------------------------------------------
// Rendering off screen: the same chain in an OfflineAudioContext, with a fixed
// seed and no wander, so the result is the same every time.

export async function render(sound: Sound, opts: Options = {}, sampleRate = 44100): Promise<AudioBuffer> {
  const space = opts.space ?? sound.defaults?.space ?? BASE.space
  const seconds = sound.length + 0.1 + space * 1.2
  const ctx = new OfflineAudioContext(2, Math.ceil(seconds * sampleRate), sampleRate)
  schedule(ctx, sound, { ...opts, vary: 0 }, 0.004, seeded(1))
  return ctx.startRendering()
}

/** An AudioBuffer as a 16-bit .wav file. */
export function toWav(buffer: AudioBuffer): Blob {
  const ch = buffer.numberOfChannels
  const n = buffer.length
  const bytes = 44 + n * ch * 2
  const view = new DataView(new ArrayBuffer(bytes))
  const str = (at: number, s: string) => { for (let i = 0; i < s.length; i++) view.setUint8(at + i, s.charCodeAt(i)) }
  str(0, "RIFF"); view.setUint32(4, bytes - 8, true); str(8, "WAVE")
  str(12, "fmt "); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, ch, true)
  view.setUint32(24, buffer.sampleRate, true); view.setUint32(28, buffer.sampleRate * ch * 2, true)
  view.setUint16(32, ch * 2, true); view.setUint16(34, 16, true)
  str(36, "data"); view.setUint32(40, n * ch * 2, true)
  const data = Array.from({ length: ch }, (_, c) => buffer.getChannelData(c))
  let at = 44
  for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) {
    const s = Math.max(-1, Math.min(1, data[c][i]))
    view.setInt16(at, s < 0 ? s * 0x8000 : s * 0x7fff, true)
    at += 2
  }
  return new Blob([view], { type: "audio/wav" })
}
