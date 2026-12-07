// Clack. Two deep clacks in a hollow casing, 160ms apart. Built on Anixxi's switch clack.
// designlang sound library. Made live with the Web Audio API; no audio file.
import { play, strike, type Options, type Sound } from "./lib/sound"

export const clack: Sound = {
  name: "Clack",
  length: 0.32,
  level: 1.02,
  defaults: { space: 0.06 },
  vary: 0.05,
  render(v) {
    strike(v, { material: "switch", pre: true, thud: 62, thudDecay: 0.04, thudGain: 0.72, body: 104, bodyDecay: 0.022, bodyGain: 0.42, chamber: [240, 0.025, 0.55], spread: 8, weight: 1.8, pan: -0.08, seed: 3 })
    strike(v, { at: 0.16, material: "switch", shift: 0.95, pre: true, thud: 58, thudDecay: 0.036, thudGain: 0.68, body: 98, bodyDecay: 0.02, bodyGain: 0.42, chamber: [228, 0.022, 0.52], spread: 8, weight: 1.8, gain: 0.44, pan: 0.08, seed: 4 })
  },
}

/** Plays Clack. Call it from a click, a key press or a tap. */
export function playClack(options?: Options) {
  play(clack, options)
}
