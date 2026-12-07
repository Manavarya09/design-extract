// Click. A small ceramic click: hard, clean and short, with only a touch of weight.
// designlang sound library. Made live with the Web Audio API; no audio file.
import { play, strike, type Options, type Sound } from "./lib/sound"

export const click: Sound = {
  name: "Click",
  length: 0.04,
  level: 0.52,
  defaults: { space: 0.06 },
  render(v) {
    strike(v, { material: "ceramic", freq: 1450, hardness: 0.95, ring: 0.35, thud: 110, thudDecay: 0.012, thudGain: 0.35, seed: 5 })
  },
}

/** Plays Click. Call it from a click, a key press or a tap. */
export function playClick(options?: Options) {
  play(click, options)
}
