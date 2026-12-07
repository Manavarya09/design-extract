// Error. Two low wooden knocks falling a tone: firm, never a buzzer.
// designlang sound library. Made live with the Web Audio API; no audio file.
import { play, strike, type Options, type Sound } from "./lib/sound"

export const error: Sound = {
  name: "Error",
  length: 0.4,
  level: 1.32,
  defaults: { space: 0.12 },
  render(v) {
    ;[262, 233].forEach((freq, i) => {
      strike(v, { at: i * 0.12, material: "wood", freq, hardness: 0.45, ring: 0.8, thud: 60, thudDecay: 0.05, thudGain: 0.5, body: 98, bodyDecay: 0.03, bodyGain: 0.3, weight: 1.8, seed: 30 + i })
    })
  },
}

/** Plays Error. Call it from a click, a key press or a tap. */
export function playError(options?: Options) {
  play(error, options)
}
