// Coin clink. Two small coins touching: a metallic clink with a wide shimmer.
// designlang sound library. Made live with the Web Audio API; no audio file.
import { play, strike, type Options, type Sound } from "./lib/sound"

export const coin: Sound = {
  name: "Coin clink",
  length: 0.7,
  level: 0.56,
  defaults: { space: 0.3 },
  render(v) {
    strike(v, { material: "metal", freq: 2100, hardness: 1, ring: 1.4, spread: 14, seed: 74 })
    strike(v, { at: 0.05, material: "metal", freq: 2680, hardness: 1, ring: 1.2, spread: 14, gain: 0.38, seed: 75 })
  },
}

/** Plays Coin clink. Call it from a click, a key press or a tap. */
export function playCoin(options?: Options) {
  play(coin, options)
}
