// Tap. The default press: a polished wooden button with a low, felt body.
// designlang sound library. Made live with the Web Audio API; no audio file.
import { play, strike, type Options, type Sound } from "./lib/sound"

export const tap: Sound = {
  name: "Tap",
  length: 0.1,
  level: 0.79,
  defaults: { space: 0.1 },
  render(v) {
    strike(v, { material: "wood", freq: 420, hardness: 0.7, thud: 68, thudDecay: 0.03, thudGain: 0.8, body: 140, bodyDecay: 0.02, bodyGain: 0.3, chamber: [250, 0.02, 0.35], seed: 3 })
  },
}

/** Plays Tap. Call it from a click, a key press or a tap. */
export function playTap(options?: Options) {
  play(tap, options)
}
