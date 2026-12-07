// Notification. Two kalimba tines a fifth apart (E, B).
// designlang sound library. Made live with the Web Audio API; no audio file.
import { play, strike, type Options, type Sound } from "./lib/sound"

export const notification: Sound = {
  name: "Notification",
  length: 1.4,
  level: 0.86,
  defaults: { space: 0.4 },
  render(v) {
    strike(v, { material: "tine", freq: 659.25, ring: 1, spread: 6, gain: 0.46, seed: 43 })
    strike(v, { at: 0.12, material: "tine", freq: 987.77, ring: 1.1, spread: 6, gain: 0.42, seed: 44 })
  },
}

/** Plays Notification. Call it from a click, a key press or a tap. */
export function playNotification(options?: Options) {
  play(notification, options)
}
