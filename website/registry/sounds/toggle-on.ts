// Toggle on. A switch going on: a lever lets go, a firm strike, a faint glass note.
// designlang sound library. Made live with the Web Audio API; no audio file.
import { play, strike, type Options, type Sound } from "./lib/sound"

export const toggleOn: Sound = {
  name: "Toggle on",
  length: 0.13,
  level: 0.97,
  defaults: { space: 0.12 },
  render(v) {
    strike(v, { material: "switch", shift: 1.06, pre: true, thud: 72, thudGain: 0.6, body: 118, bodyGain: 0.34, chamber: [320, 0.018, 0.45], spread: 6, seed: 3 })
    strike(v, { at: 0.003, material: "glass", freq: 1760, hardness: 0.6, ring: 0.12, gain: 0.08, seed: 14 })
  },
}

/** Plays Toggle on. Call it from a click, a key press or a tap. */
export function playToggleOn(options?: Options) {
  play(toggleOn, options)
}
