// Slider step. One metal detent. Pass value (0 to 1) and it rises an octave across the slider.
// designlang sound library. Made live with the Web Audio API; no audio file.
import { play, strike, type Options, type Sound } from "./lib/sound"

export const slider: Sound = {
  name: "Slider step",
  length: 0.02,
  level: 0.76,
  defaults: { space: 0.03, volume: 0.55, value: 0.5 },
  vary: 0.03,
  render(v) {
    const freq = 1500 * 2 ** Math.max(0, Math.min(1, v.p.value))
    strike(v, { material: "metal", freq, hardness: 0.95, ring: 0.05, thud: 140, thudDecay: 0.006, thudGain: 0.3, seed: 9 })
  },
}

/** Plays Slider step. Call it from a click, a key press or a tap. */
export function playSlider(options?: Options) {
  play(slider, options)
}
