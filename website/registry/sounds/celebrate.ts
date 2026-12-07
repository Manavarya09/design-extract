// Celebrate. A rising run of tines over a low vibraphone note: a milestone.
// designlang sound library. Made live with the Web Audio API; no audio file.
import { play, noise, strike, type Options, type Sound } from "./lib/sound"

export const celebrate: Sound = {
  name: "Celebrate",
  length: 1.3,
  level: 0.68,
  defaults: { space: 0.5 },
  render(v) {
    strike(v, { material: "vibe", freq: 261.63, ring: 0.8, spread: 6, gain: 0.3, seed: 76 })
    ;[523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => strike(v, { at: i * 0.06, material: "tine", freq, ring: 0.9, spread: 8, gain: 0.35, seed: 77 + i }))
    noise(v, { type: "highpass", freq: 6500, attack: 0.15, decay: 0.6, gain: 0.03, pan: -0.5, panTo: 0.5 })
  },
}

/** Plays Celebrate. Call it from a click, a key press or a tap. */
export function playCelebrate(options?: Options) {
  play(celebrate, options)
}
