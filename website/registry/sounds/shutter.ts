// Shutter. A camera shutter: two machined strikes, the blades and the mirror.
// designlang sound library. Made live with the Web Audio API; no audio file.
import { play, noise, strike, type Options, type Sound } from "./lib/sound"

export const shutter: Sound = {
  name: "Shutter",
  length: 0.13,
  level: 0.8,
  defaults: { space: 0.1 },
  render(v) {
    strike(v, { material: "metal", freq: 1100, hardness: 1, ring: 0.08, thud: 85, thudDecay: 0.025, thudGain: 0.7, chamber: [420, 0.015, 0.3], seed: 81 })
    noise(v, { type: "bandpass", freq: 2600, q: 1.2, decay: 0.02, gain: 0.2 })
    strike(v, { at: 0.075, material: "metal", freq: 900, hardness: 1, ring: 0.07, thud: 75, thudDecay: 0.025, thudGain: 0.6, gain: 0.42, seed: 82 })
  },
}

/** Plays Shutter. Call it from a click, a key press or a tap. */
export function playShutter(options?: Options) {
  play(shutter, options)
}
