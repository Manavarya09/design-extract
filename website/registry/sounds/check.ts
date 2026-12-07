// Check. A soft wooden pop with a glint of glass.
// designlang sound library. Made live with the Web Audio API; no audio file.
import { play, strike, type Options, type Sound } from "./lib/sound"

export const check: Sound = {
  name: "Check",
  length: 0.15,
  level: 0.72,
  defaults: { space: 0.15 },
  render(v) {
    strike(v, { material: "wood", freq: 560, hardness: 0.6, ring: 0.6, thud: 90, thudDecay: 0.015, thudGain: 0.4, seed: 6 })
    strike(v, { at: 0.028, material: "glass", freq: 1975.53, hardness: 0.6, ring: 0.18, gain: 0.14, spread: 8, seed: 15 })
  },
}

/** Plays Check. Call it from a click, a key press or a tap. */
export function playCheck(options?: Options) {
  play(check, options)
}
