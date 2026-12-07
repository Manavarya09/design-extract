// Drop. Something set down on felt: a deep thud with a tiny bounce.
// designlang sound library. Made live with the Web Audio API; no audio file.
import { play, strike, type Options, type Sound } from "./lib/sound"

export const drop: Sound = {
  name: "Drop",
  length: 0.25,
  level: 1.42,
  defaults: { space: 0.1 },
  render(v) {
    strike(v, { material: "felt", freq: 200, hardness: 0.3, thud: 48, thudDecay: 0.07, thudGain: 0.6, body: 82, bodyDecay: 0.04, bodyGain: 0.4, chamber: [250, 0.03, 0.6], weight: 1.9, seed: 63 })
    strike(v, { at: 0.09, material: "felt", freq: 240, hardness: 0.3, thud: 55, thudDecay: 0.03, thudGain: 0.4, gain: 0.2, seed: 64 })
  },
}

/** Plays Drop. Call it from a click, a key press or a tap. */
export function playDrop(options?: Options) {
  play(drop, options)
}
