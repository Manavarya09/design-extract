// Unlock. Two machined clicks, then two tines rising: you are in.
// designlang sound library. Made live with the Web Audio API; no audio file.
import { play, strike, type Options, type Sound } from "./lib/sound"

export const unlock: Sound = {
  name: "Unlock",
  length: 1,
  level: 0.74,
  defaults: { space: 0.3 },
  render(v) {
    strike(v, { material: "metal", freq: 900, hardness: 0.95, ring: 0.12, pre: true, thud: 80, thudDecay: 0.02, thudGain: 0.5, seed: 70 })
    strike(v, { at: 0.06, material: "metal", freq: 1200, hardness: 0.95, ring: 0.1, thud: 90, thudDecay: 0.02, thudGain: 0.45, gain: 0.45, seed: 71 })
    strike(v, { at: 0.11, material: "tine", freq: 783.99, ring: 1, spread: 6, gain: 0.35, seed: 72 })
    strike(v, { at: 0.16, material: "tine", freq: 1174.66, ring: 1, spread: 6, gain: 0.3, seed: 73 })
  },
}

/** Plays Unlock. Call it from a click, a key press or a tap. */
export function playUnlock(options?: Options) {
  play(unlock, options)
}
