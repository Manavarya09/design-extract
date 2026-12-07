// Message sent. A short rush of air that lands on a pop: it left.
// designlang sound library. Made live with the Web Audio API; no audio file.
import { play, tone, noise, strike, type Options, type Sound } from "./lib/sound"

export const sent: Sound = {
  name: "Message sent",
  length: 0.25,
  level: 1.31,
  defaults: { space: 0.18 },
  render(v) {
    noise(v, { type: "bandpass", freq: 500, to: 2800, q: 1.2, attack: 0.1, decay: 0.08, gain: 0.22, pan: -0.3, panTo: 0.3 })
    tone(v, { freq: 700, to: 1150, glide: 0.03, at: 0.15, decay: 0.08, gain: 0.26 })
    strike(v, { at: 0.15, material: "felt", freq: 220, hardness: 0.3, thud: 85, thudDecay: 0.025, thudGain: 0.55, gain: 0.25, seed: 46 })
  },
}

/** Plays Message sent. Call it from a click, a key press or a tap. */
export function playSent(options?: Options) {
  play(sent, options)
}
