// Complete. A singing bowl and a high tine: something long is finished.
// designlang sound library. Made live with the Web Audio API; no audio file.
import { play, noise, strike, type Options, type Sound } from "./lib/sound"

export const complete: Sound = {
  name: "Complete",
  length: 1.6,
  level: 1.55,
  defaults: { space: 0.4 },
  render(v) {
    strike(v, { material: "bowl", freq: 523.25, hardness: 0.3, ring: 0.6, spread: 10, gain: 0.5, seed: 40 })
    strike(v, { at: 0.08, material: "tine", freq: 1046.5, ring: 0.8, spread: 6, gain: 0.3, seed: 41 })
    noise(v, { type: "highpass", freq: 6500, attack: 0.1, decay: 0.4, gain: 0.02, pan: -0.3, panTo: 0.3 })
  },
}

/** Plays Complete. Call it from a click, a key press or a tap. */
export function playComplete(options?: Options) {
  play(complete, options)
}
