// Notice. One marimba note: for your information.
// designlang sound library. Made live with the Web Audio API; no audio file.
import { play, strike, type Options, type Sound } from "./lib/sound"

export const info: Sound = {
  name: "Notice",
  length: 0.6,
  level: 0.72,
  defaults: { space: 0.25 },
  render(v) {
    strike(v, { material: "bar", freq: 587.33, hardness: 0.45, ring: 0.9, spread: 4, seed: 42 })
  },
}

/** Plays Notice. Call it from a click, a key press or a tap. */
export function playInfo(options?: Options) {
  play(info, options)
}
