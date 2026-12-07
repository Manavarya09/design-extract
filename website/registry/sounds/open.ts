// Open. Rising air that settles with a soft click: a sheet or menu opening.
// designlang sound library. Made live with the Web Audio API; no audio file.
import { play, tone, noise, strike, type Options, type Sound } from "./lib/sound"

export const open: Sound = {
  name: "Open",
  length: 0.3,
  level: 1.12,
  defaults: { space: 0.2 },
  render(v) {
    noise(v, { type: "bandpass", freq: 300, to: 1400, q: 1, attack: 0.12, decay: 0.1, gain: 0.22 })
    tone(v, { freq: 220, to: 440, glide: 0.2, attack: 0.08, decay: 0.14, gain: 0.1 })
    strike(v, { at: 0.2, material: "felt", freq: 280, hardness: 0.3, thud: 70, thudDecay: 0.03, thudGain: 0.42, chamber: [300, 0.02, 0.4], gain: 0.35, seed: 60 })
  },
}

/** Plays Open. Call it from a click, a key press or a tap. */
export function playOpen(options?: Options) {
  play(open, options)
}
