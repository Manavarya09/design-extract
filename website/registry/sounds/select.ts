// Select. One short note on a rosewood bar: "this one".
// designlang sound library. Made live with the Web Audio API; no audio file.
import { play, strike, type Options, type Sound } from "./lib/sound"

export const select: Sound = {
  name: "Select",
  length: 0.3,
  level: 0.55,
  defaults: { space: 0.15 },
  render(v) {
    strike(v, { material: "bar", freq: 659.25, hardness: 0.55, ring: 0.45, thud: 120, thudDecay: 0.012, thudGain: 0.25, seed: 4 })
  },
}

/** Plays Select. Call it from a click, a key press or a tap. */
export function playSelect(options?: Options) {
  play(select, options)
}
