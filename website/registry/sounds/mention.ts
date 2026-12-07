// Mention. A glass ping over a low tine: somebody means you.
// designlang sound library. Made live with the Web Audio API; no audio file.
import { play, strike, type Options, type Sound } from "./lib/sound"

export const mention: Sound = {
  name: "Mention",
  length: 1,
  level: 1.06,
  defaults: { space: 0.35 },
  render(v) {
    strike(v, { material: "glass", freq: 1567.98, hardness: 0.65, ring: 0.9, spread: 9, gain: 0.45, seed: 47 })
    strike(v, { at: 0.004, material: "tine", freq: 783.99, ring: 0.6, gain: 0.2, seed: 48 })
  },
}

/** Plays Mention. Call it from a click, a key press or a tap. */
export function playMention(options?: Options) {
  play(mention, options)
}
