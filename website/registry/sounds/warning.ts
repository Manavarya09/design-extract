// Warning. The same marimba note twice: look at this.
// designlang sound library. Made live with the Web Audio API; no audio file.
import { play, strike, type Options, type Sound } from "./lib/sound"

export const warning: Sound = {
  name: "Warning",
  length: 0.5,
  level: 0.57,
  defaults: { space: 0.15 },
  render(v) {
    ;[0, 0.14].forEach((at) => strike(v, { at, material: "bar", freq: 440, hardness: 0.45, ring: 0.5, spread: 4, seed: 33 }))
  },
}

/** Plays Warning. Call it from a click, a key press or a tap. */
export function playWarning(options?: Options) {
  play(warning, options)
}
