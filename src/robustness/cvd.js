// Colour-vision simulation with the standard matrices.
//
// Protanopia, deuteranopia and tritanopia use the Machado, Oliveira and
// Fernandes (2009) full-severity matrices, applied to linear-light RGB.
// Achromatopsia is relative luminance (Rec. 709 weights) copied to all three
// channels. Pure maths, no browser: it runs on a screenshot's pixels or on a
// handful of palette colours.

import { PNG } from 'pngjs';

export const CVD_TYPES = Object.freeze(['protanopia', 'deuteranopia', 'tritanopia', 'achromatopsia']);

export const CVD_LABELS = Object.freeze({
  protanopia: 'Protanopia (no red cones)',
  deuteranopia: 'Deuteranopia (no green cones)',
  tritanopia: 'Tritanopia (no blue cones)',
  achromatopsia: 'Achromatopsia (no colour)',
});

// Row-major 3x3, applied to [r, g, b] in linear light.
export const CVD_MATRICES = Object.freeze({
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
  achromatopsia: [
    [0.2126, 0.7152, 0.0722],
    [0.2126, 0.7152, 0.0722],
    [0.2126, 0.7152, 0.0722],
  ],
});

const toLinear = (c8) => {
  const c = c8 / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const toSrgb8 = (l) => {
  const v = Math.min(1, Math.max(0, l));
  const c = v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;
  return Math.round(c * 255);
};

// 256-entry table so a whole screenshot does not call Math.pow per pixel.
const LIN = Float64Array.from({ length: 256 }, (_, i) => toLinear(i));

/** [r, g, b] (0-255) as seen with the given deficiency. */
export function simulateRgb([r, g, b], type) {
  const m = CVD_MATRICES[type];
  if (!m) throw new Error(`unknown colour-vision type: ${type}`);
  const lr = toLinear(r), lg = toLinear(g), lb = toLinear(b);
  return [
    toSrgb8(m[0][0] * lr + m[0][1] * lg + m[0][2] * lb),
    toSrgb8(m[1][0] * lr + m[1][1] * lg + m[1][2] * lb),
    toSrgb8(m[2][0] * lr + m[2][1] * lg + m[2][2] * lb),
  ];
}

export function hexToRgb(hex) {
  const h = String(hex || '').replace('#', '');
  const n = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  if (!/^[0-9a-f]{6}$/i.test(n)) return null;
  const i = parseInt(n, 16);
  return [(i >> 16) & 255, (i >> 8) & 255, i & 255];
}

export function rgbToHex([r, g, b]) {
  return `#${[r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;
}

export function simulateHex(hex, type) {
  const rgb = hexToRgb(hex);
  return rgb ? rgbToHex(simulateRgb(rgb, type)) : null;
}

/** Simulate every pixel of a decoded RGBA buffer. Returns a new buffer. */
export function simulatePixels(rgba, type) {
  const m = CVD_MATRICES[type];
  if (!m) throw new Error(`unknown colour-vision type: ${type}`);
  const out = Buffer.from(rgba);
  for (let i = 0; i < out.length; i += 4) {
    const lr = LIN[out[i]], lg = LIN[out[i + 1]], lb = LIN[out[i + 2]];
    out[i] = toSrgb8(m[0][0] * lr + m[0][1] * lg + m[0][2] * lb);
    out[i + 1] = toSrgb8(m[1][0] * lr + m[1][1] * lg + m[1][2] * lb);
    out[i + 2] = toSrgb8(m[2][0] * lr + m[2][1] * lg + m[2][2] * lb);
  }
  return out;
}

/** Box-filter a decoded PNG down to at most maxWidth pixels wide (keeps files small). */
export function downscalePng(png, maxWidth) {
  if (!maxWidth || png.width <= maxWidth) return png;
  const f = Math.ceil(png.width / maxWidth);
  const w = Math.floor(png.width / f), h = Math.floor(png.height / f);
  const out = new PNG({ width: w, height: h });
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let dy = 0; dy < f; dy++) {
        for (let dx = 0; dx < f; dx++) {
          const i = ((y * f + dy) * png.width + (x * f + dx)) * 4;
          r += png.data[i]; g += png.data[i + 1]; b += png.data[i + 2]; a += png.data[i + 3];
        }
      }
      const n = f * f, o = (y * w + x) * 4;
      out.data[o] = r / n; out.data[o + 1] = g / n; out.data[o + 2] = b / n; out.data[o + 3] = a / n;
    }
  }
  return out;
}

/** PNG buffer in, simulated PNG buffer out. maxWidth downsamples first. */
export function simulatePng(buffer, type, { maxWidth = 0 } = {}) {
  const png = downscalePng(PNG.sync.read(buffer), maxWidth);
  const out = new PNG({ width: png.width, height: png.height });
  simulatePixels(png.data, type).copy(out.data);
  return PNG.sync.write(out, { deflateLevel: 6 });
}

/** All four simulations of one screenshot: { protanopia: Buffer, ... }. */
export function simulateAll(buffer, opts = {}) {
  const out = {};
  for (const t of CVD_TYPES) out[t] = simulatePng(buffer, t, opts);
  return out;
}

// ---- telling colours apart ----------------------------------------------

function toLab([r, g, b]) {
  const lr = toLinear(r), lg = toLinear(g), lb = toLinear(b);
  const x = (0.4124 * lr + 0.3576 * lg + 0.1805 * lb) / 0.95047;
  const y = 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
  const z = (0.0193 * lr + 0.1192 * lg + 0.9505 * lb) / 1.08883;
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);
  const fx = f(x), fy = f(y), fz = f(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

/** CIE76 colour difference between two [r, g, b]. About 2.3 is a just-noticeable difference. */
export function deltaE(a, b) {
  const [l1, a1, b1] = toLab(a), [l2, a2, b2] = toLab(b);
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2);
}

export const CONFUSION = Object.freeze({ distinct: 25, confused: 12 });

function lum([r, g, b]) { return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b); }
export function contrastRgb(a, b) {
  const la = lum(a), lb = lum(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/**
 * Pairs of colours that look clearly different to typical vision (deltaE >=
 * distinct) but close together under a deficiency (deltaE < confused).
 * Input: hex strings. Output sorted worst first.
 */
export function confusablePairs(hexes, type, { distinct = CONFUSION.distinct, confused = CONFUSION.confused } = {}) {
  const list = [...new Set((hexes || []).map((h) => String(h).toLowerCase()))]
    .map((h) => ({ hex: h, rgb: hexToRgb(h) })).filter((c) => c.rgb);
  const out = [];
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const normal = deltaE(list[i].rgb, list[j].rgb);
      if (normal < distinct) continue;
      const sim = deltaE(simulateRgb(list[i].rgb, type), simulateRgb(list[j].rgb, type));
      if (sim < confused) {
        out.push({ a: list[i].hex, b: list[j].hex, normal: Math.round(normal * 10) / 10, simulated: Math.round(sim * 10) / 10, type });
      }
    }
  }
  return out.sort((x, y) => x.simulated - y.simulated);
}

/**
 * Colour-only information, from what the page reported.
 *  links:   inline links { selector, text, color, surround, cue } where `cue`
 *           is true when an underline, weight change or similar sets them apart.
 *           WCAG 1.4.1 needs a 3:1 difference from the surrounding text
 *           otherwise, and 3:1 only helps when it can be seen.
 *  signals: status elements (alerts, badges, error and success states)
 *           { selector, label, color, cue } where `cue` is true when an icon or
 *           pattern carries the meaning too.
 * Each finding lists the deficiencies under which the colour cue is lost.
 */
export function colorOnlyFindings({ links = [], signals = [] } = {}, types = CVD_TYPES) {
  const findings = [];
  for (const l of links) {
    if (l.cue) continue;
    const fg = hexToRgb(l.color), around = hexToRgb(l.surround);
    if (!fg || !around) continue;
    const ratio = contrastRgb(fg, around);
    if (ratio >= 3) continue; // told apart by lightness alone
    const lostFor = types.filter((t) => deltaE(simulateRgb(fg, t), simulateRgb(around, t)) < CONFUSION.confused);
    findings.push({
      kind: 'link', selector: l.selector, text: l.text, color: l.color, surround: l.surround,
      ratio: Math.round(ratio * 100) / 100, lostFor, rule: '1.4.1',
    });
  }
  const bare = signals.filter((s) => !s.cue && hexToRgb(s.color));
  for (let i = 0; i < bare.length; i++) {
    for (let j = i + 1; j < bare.length; j++) {
      if (bare[i].color.toLowerCase() === bare[j].color.toLowerCase()) continue;
      const a = hexToRgb(bare[i].color), b = hexToRgb(bare[j].color);
      if (deltaE(a, b) < CONFUSION.distinct) continue;
      const lostFor = types.filter((t) => deltaE(simulateRgb(a, t), simulateRgb(b, t)) < CONFUSION.confused);
      if (lostFor.length) {
        findings.push({
          kind: 'state-pair', selector: bare[i].selector, other: bare[j].selector, label: bare[i].label, otherLabel: bare[j].label,
          color: bare[i].color, otherColor: bare[j].color, lostFor, rule: '1.4.1',
        });
      }
    }
  }
  return findings;
}
