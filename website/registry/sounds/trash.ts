// Delete. Paper crumpling into a metal bin.
// designlang sound library. Made live with the Web Audio API; no audio file.
import { play, noise, strike, type Options, type Sound } from "./lib/sound"

export const trash: Sound = {
  name: "Delete",
  length: 0.32,
  level: 0.93,
  defaults: { space: 0.12 },
  render(v) {
    noise(v, { type: "bandpass", freq: 2800, to: 500, q: 1.1, attack: 0.02, decay: 0.16, gain: 0.26, pan: 0.3, panTo: -0.2 })
    for (let i = 0; i < 5; i++) noise(v, { type: "bandpass", freq: 1800 + v.rand() * 2200, q: 3, at: v.rand() * 0.12, decay: 0.006, gain: 0.1 })
    strike(v, { at: 0.17, material: "metal", freq: 310, hardness: 0.5, ring: 0.25, thud: 62, thudDecay: 0.05, thudGain: 0.9, body: 95, bodyGain: 0.4, chamber: [210, 0.04, 0.4], seed: 85 })
  },
}

/** Plays Delete. Call it from a click, a key press or a tap. */
export function playTrash(options?: Options) {
  play(trash, options)
}
