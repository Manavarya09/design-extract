// Button press. A deep, heavy press: a felt pad landing on wood, with a low thud you feel.
// designlang sound library. Made live with the Web Audio API; no audio file.
import { play, strike, type Options, type Sound } from "./lib/sound"

export const press: Sound = {
  name: "Button press",
  length: 0.2,
  level: 1,
  defaults: { space: 0.12 },
  render(v) {
    strike(v, { material: "felt", freq: 150, hardness: 0.2, thud: 52, thudDecay: 0.06, thudGain: 0.7, body: 88, bodyDecay: 0.035, bodyGain: 0.45, chamber: [260, 0.03, 0.6], weight: 1.9, seed: 7 })
    strike(v, { material: "wood", freq: 600, hardness: 0.6, ring: 0.5, gain: 0.34, seed: 8 })
  },
}

/** Plays Button press. Call it from a click, a key press or a tap. */
export function playPress(options?: Options) {
  play(press, options)
}
