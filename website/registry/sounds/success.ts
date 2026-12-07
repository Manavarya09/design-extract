// Success. Three vibraphone notes rising (C, E, G), with a slow shimmer.
// designlang sound library. Made live with the Web Audio API; no audio file.
import { play, strike, type Options, type Sound } from "./lib/sound"

export const success: Sound = {
  name: "Success",
  length: 1.3,
  level: 0.96,
  defaults: { space: 0.35 },
  render(v) {
    ;[523.25, 659.25, 783.99].forEach((freq, i) => {
      strike(v, { at: i * 0.07, material: "vibe", freq, hardness: 0.4, ring: i === 2 ? 0.9 : 0.6, spread: 7, gain: i === 2 ? 0.5 : 0.42, seed: 20 + i })
    })
  },
}

/** Plays Success. Call it from a click, a key press or a tap. */
export function playSuccess(options?: Options) {
  play(success, options)
}
