// Toggle off. A switch going off: the same strike, a shade lower and softer.
// designlang sound library. Made live with the Web Audio API; no audio file.
import { play, strike, type Options, type Sound } from "./lib/sound"

export const toggleOff: Sound = {
  name: "Toggle off",
  length: 0.12,
  level: 1.03,
  defaults: { space: 0.12 },
  render(v) {
    strike(v, { material: "switch", shift: 0.93, pre: true, thud: 66, thudGain: 0.58, body: 104, bodyGain: 0.34, chamber: [290, 0.018, 0.45], spread: 6, gain: 0.46, seed: 4 })
  },
}

/** Plays Toggle off. Call it from a click, a key press or a tap. */
export function playToggleOff(options?: Options) {
  play(toggleOff, options)
}
