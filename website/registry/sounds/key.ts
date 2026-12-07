// Key press. A stone-capped key: the press with its bottom-out, then the lighter release.
// designlang sound library. Made live with the Web Audio API; no audio file.
import { play, strike, type Options, type Sound } from "./lib/sound"

export const key: Sound = {
  name: "Key press",
  length: 0.07,
  level: 0.93,
  defaults: { space: 0.05, volume: 0.5 },
  vary: 0.5,
  render(v) {
    const cap = 900 + v.rand() * 160
    strike(v, { material: "stone", freq: cap, hardness: 0.85, ring: 0.8, pre: true, thud: 95, thudDecay: 0.02, thudGain: 0.55, chamber: [320, 0.012, 0.4], seed: 11 + Math.floor(v.rand() * 6) })
    strike(v, { at: 0.05, material: "stone", freq: cap * 1.6, hardness: 0.9, ring: 0.4, gain: 0.14, seed: 21 })
  },
}

/** Plays Key press. Call it from a click, a key press or a tap. */
export function playKey(options?: Options) {
  play(key, options)
}
