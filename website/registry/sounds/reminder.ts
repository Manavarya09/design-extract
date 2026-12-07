// Reminder bell. A singing bowl (G4), with its slow beating and long ring.
// designlang sound library. Made live with the Web Audio API; no audio file.
import { play, strike, type Options, type Sound } from "./lib/sound"

export const reminder: Sound = {
  name: "Reminder bell",
  length: 2.6,
  level: 0.92,
  defaults: { space: 0.45 },
  render(v) {
    strike(v, { material: "bowl", freq: 392, hardness: 0.25, ring: 1.1, spread: 12, gain: 0.55, seed: 50 })
  },
}

/** Plays Reminder bell. Call it from a click, a key press or a tap. */
export function playReminder(options?: Options) {
  play(reminder, options)
}
