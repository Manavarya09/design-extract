// Latch switch. A heavy metal latch: the strike, the catch, a short ring.
// designlang sound library. Made live with the Web Audio API; no audio file.
import { play, strike, type Options, type Sound } from "./lib/sound"

export const latch: Sound = {
  name: "Latch switch",
  length: 0.12,
  level: 0.68,
  defaults: { space: 0.08 },
  render(v) {
    strike(v, { material: "metal", freq: 820, hardness: 0.95, ring: 0.18, pre: true, thud: 58, thudDecay: 0.045, thudGain: 1, body: 96, bodyGain: 0.5, chamber: [240, 0.03, 0.4], weight: 1.9, seed: 13 })
    strike(v, { at: 0.032, material: "metal", freq: 1400, hardness: 0.9, ring: 0.1, gain: 0.25, seed: 17 })
  },
}

/** Plays Latch switch. Call it from a click, a key press or a tap. */
export function playLatch(options?: Options) {
  play(latch, options)
}
