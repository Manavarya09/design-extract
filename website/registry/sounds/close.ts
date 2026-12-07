// Close. Falling air that lands with a soft thud: a sheet or menu closing.
// designlang sound library. Made live with the Web Audio API; no audio file.
import { play, tone, noise, strike, type Options, type Sound } from "./lib/sound"

export const close: Sound = {
  name: "Close",
  length: 0.28,
  level: 0.93,
  defaults: { space: 0.15 },
  render(v) {
    noise(v, { type: "bandpass", freq: 1400, to: 300, q: 1, attack: 0.08, decay: 0.12, gain: 0.22 })
    tone(v, { freq: 440, to: 220, glide: 0.18, attack: 0.05, decay: 0.14, gain: 0.1 })
    strike(v, { at: 0.17, material: "wood", freq: 300, hardness: 0.4, thud: 58, thudDecay: 0.04, thudGain: 0.9, body: 92, bodyGain: 0.35, gain: 0.45, seed: 61 })
  },
}

/** Plays Close. Call it from a click, a key press or a tap. */
export function playClose(options?: Options) {
  play(close, options)
}
