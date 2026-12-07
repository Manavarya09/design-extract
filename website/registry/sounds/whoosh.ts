// Whoosh. Air passing from left to right.
// designlang sound library. Made live with the Web Audio API; no audio file.
import { play, tone, noise, type Options, type Sound } from "./lib/sound"

export const whoosh: Sound = {
  name: "Whoosh",
  length: 0.45,
  level: 2.52,
  defaults: { space: 0.2 },
  render(v) {
    noise(v, { type: "bandpass", freq: 220, to: 1800, q: 0.8, attack: 0.2, decay: 0.25, gain: 0.45, pan: -0.6, panTo: 0.6 })
    noise(v, { type: "lowpass", freq: 700, attack: 0.15, decay: 0.2, gain: 0.14, pan: -0.3, panTo: 0.3 })
    tone(v, { freq: 70, to: 50, attack: 0.12, decay: 0.25, gain: 0.08 })
  },
}

/** Plays Whoosh. Call it from a click, a key press or a tap. */
export function playWhoosh(options?: Options) {
  play(whoosh, options)
}
