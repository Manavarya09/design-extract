// Pop. A round bubble pop: something appeared.
// designlang sound library. Made live with the Web Audio API; no audio file.
import { play, tone, strike, type Options, type Sound } from "./lib/sound"

export const pop: Sound = {
  name: "Pop",
  length: 0.09,
  level: 1.38,
  defaults: { space: 0.15 },
  render(v) {
    tone(v, { freq: 220, to: 720, glide: 0.03, attack: 0.001, decay: 0.07, gain: 0.42 })
    strike(v, { material: "felt", freq: 260, hardness: 0.3, thud: 90, thudDecay: 0.02, thudGain: 0.5, gain: 0.25, seed: 62 })
  },
}

/** Plays Pop. Call it from a click, a key press or a tap. */
export function playPop(options?: Options) {
  play(pop, options)
}
