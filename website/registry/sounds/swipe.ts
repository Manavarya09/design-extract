// Swipe. A quick, light swipe of air.
// designlang sound library. Made live with the Web Audio API; no audio file.
import { play, noise, type Options, type Sound } from "./lib/sound"

export const swipe: Sound = {
  name: "Swipe",
  length: 0.16,
  level: 3.28,
  defaults: { space: 0.12 },
  render(v) {
    noise(v, { type: "bandpass", freq: 700, to: 3200, q: 1, attack: 0.06, decay: 0.1, gain: 0.3, pan: -0.4, panTo: 0.4 })
    noise(v, { type: "lowpass", freq: 600, attack: 0.05, decay: 0.08, gain: 0.12 })
  },
}

/** Plays Swipe. Call it from a click, a key press or a tap. */
export function playSwipe(options?: Options) {
  play(swipe, options)
}
