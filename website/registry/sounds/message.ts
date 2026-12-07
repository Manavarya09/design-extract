// Message in. Two bubbly pops rising: a message arrived.
// designlang sound library. Made live with the Web Audio API; no audio file.
import { play, tone, strike, type Options, type Sound } from "./lib/sound"

export const message: Sound = {
  name: "Message in",
  length: 0.2,
  level: 1.5,
  defaults: { space: 0.2 },
  render(v) {
    tone(v, { freq: 380, to: 760, glide: 0.04, decay: 0.08, gain: 0.3 })
    tone(v, { freq: 560, to: 1120, glide: 0.04, at: 0.08, decay: 0.1, gain: 0.28, width: 6 })
    strike(v, { material: "felt", freq: 240, hardness: 0.3, thud: 95, thudDecay: 0.02, thudGain: 0.5, gain: 0.22, seed: 45 })
  },
}

/** Plays Message in. Call it from a click, a key press or a tap. */
export function playMessage(options?: Options) {
  play(message, options)
}
