// Colour ramps in OKLCH.
//
// A ramp has 11 steps (50, 100 ... 900, 950) running light to dark. Lightness
// follows a curve you can tune; chroma follows a bell that peaks at the step
// the source colour sits on. Every step shares one hue. When a source colour
// is given it is placed on the nearest step unchanged, so the brand colour
// the site actually uses is a token, not an approximation.

import { hexToOklch, oklchToHex, round } from './color.js';

export const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];

export const RAMP_DEFAULTS = Object.freeze({ lMax: 0.975, lMin: 0.2, curve: 1, chromaScale: 1 });

function lightnessAt(i, { lMax, lMin, curve }) {
  const t = i / (STEPS.length - 1);
  return lMax - (lMax - lMin) * t ** curve;
}

/**
 * buildRamp({ hex, h, c, ...opts })
 *   hex          source colour; anchors the ramp (its L and C) and is kept
 *                exactly on its nearest step unless `h` or `chromaScale` change it
 *   h, c         hue (degrees) and peak chroma, used when there is no hex or
 *                to override its hue
 *   lMax, lMin   lightness of step 50 and step 950
 *   curve        lightness curve exponent (1 linear, above 1 stays light longer)
 *   chromaScale  multiplier on chroma
 * Returns { anchor, hue, steps: [{ step, hex, L, C, h }] }, light to dark.
 */
export function buildRamp({ hex = null, h = null, c = null, ...opts } = {}) {
  const o = { ...RAMP_DEFAULTS, ...opts };
  const src = hex ? hexToOklch(hex) : null;
  const hue = ((h != null ? h : src ? src.h : 0) % 360 + 360) % 360;
  const peak = (c != null ? c : src ? src.C : 0.1) * o.chromaScale;

  const Ls = STEPS.map((_, i) => lightnessAt(i, o));
  let anchor = -1;
  if (src) {
    let best = Infinity;
    Ls.forEach((L, i) => {
      const d = Math.abs(L - src.L);
      if (d < best) { best = d; anchor = i; }
    });
    Ls[anchor] = src.L;
  }
  const Lb = src ? src.L : 0.6;
  const span = Math.max(Lb - o.lMin, o.lMax - Lb, 0.2);

  const exact = src && h == null && o.chromaScale === 1;
  const steps = STEPS.map((step, i) => {
    if (i === anchor && exact) {
      const back = hexToOklch(hex);
      return { step, hex: hex.toLowerCase(), L: round(back.L), C: round(back.C), h: round(back.h, 1) };
    }
    const bell = Math.max(0.12, 1 - 0.8 * ((Ls[i] - Lb) / span) ** 2);
    const hexOut = oklchToHex({ L: Ls[i], C: peak * bell, h: hue });
    const back = hexToOklch(hexOut);
    return { step, hex: hexOut, L: round(back.L), C: round(back.C), h: round(back.h, 1) };
  });
  return { anchor: anchor >= 0 ? anchor : null, hue: round(hue, 1), steps };
}

export function rampToObject(ramp) {
  return Object.fromEntries(ramp.steps.map((s) => [String(s.step), s.hex]));
}
