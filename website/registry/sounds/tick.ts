// Tick. The smallest sound in the library: a ceramic tick.
// designlang sound library. Made live with the Web Audio API; no audio file.
import { play, strike, type Options, type Sound } from "./lib/sound"

export const tick: Sound = {
  name: "Tick",
  length: 0.015,
  level: 0.75,
  defaults: { space: 0.03, volume: 0.5 },
  render(v) {
    strike(v, { material: "ceramic", freq: 2600, hardness: 1, ring: 0.12, seed: 9 })
  },
}

/** Plays Tick. Call it from a click, a key press or a tap. */
export function playTick(options?: Options) {
  play(tick, options)
}
