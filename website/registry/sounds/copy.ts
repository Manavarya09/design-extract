// Copied. Two small ceramic ticks a fourth apart: it is on your clipboard.
// designlang sound library. Made live with the Web Audio API; no audio file.
import { play, strike, type Options, type Sound } from "./lib/sound"

export const copy: Sound = {
  name: "Copied",
  length: 0.18,
  level: 0.59,
  defaults: { space: 0.15 },
  render(v) {
    strike(v, { material: "ceramic", freq: 1479.98, hardness: 0.9, ring: 0.25, gain: 0.45, seed: 83 })
    strike(v, { at: 0.05, material: "ceramic", freq: 1975.53, hardness: 0.9, ring: 0.35, spread: 6, gain: 0.5, seed: 84 })
  },
}

/** Plays Copied. Call it from a click, a key press or a tap. */
export function playCopy(options?: Options) {
  play(copy, options)
}
