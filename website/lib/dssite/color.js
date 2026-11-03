// Colour maths for the docs pages: ramps, WCAG contrast, readable text on a
// fill. Pure and dependency free (the same code runs in the ZIP export).

export const isHex = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);

export function hexToRgb(hex) {
  const h = String(hex).replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

export function rgbToHex([r, g, b]) {
  const c = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}

export function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// WCAG 2 contrast ratio, 1 to 21.
export function contrast(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

export const round1 = (n) => Math.round(n * 10) / 10;

// How a ratio rates for normal text, large text and UI.
export function rating(ratio) {
  return {
    aaa: ratio >= 7,
    aa: ratio >= 4.5,
    large: ratio >= 3,
  };
}

// t = 0 gives a, t = 1 gives b.
export function mix(a, b, t) {
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  return rgbToHex(x.map((v, i) => v + (y[i] - v) * t));
}

// Black or white, whichever reads better on `fill`.
export function onColor(fill) {
  return contrast(fill, '#ffffff') >= contrast(fill, '#111111') ? '#ffffff' : '#111111';
}

// Move `fg` toward black or white until it reaches `min` against `bg`.
export function ensureContrast(fg, bg, min = 4.5) {
  if (contrast(fg, bg) >= min) return fg;
  const target = luminance(bg) > 0.5 ? '#000000' : '#ffffff';
  for (let t = 0.05; t <= 1.0001; t += 0.05) {
    const c = mix(fg, target, Math.min(t, 1));
    if (contrast(c, bg) >= min) return c;
  }
  return target;
}

export const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];

// Eleven steps from near-white to near-black. The colour itself sits on the
// step closest to its own lightness, lighter steps mix toward white and
// darker ones toward black, so the ramp is monotonic and the base is exact.
export function ramp(hex) {
  const L = luminance(hex);
  const at = Math.max(1, Math.min(9, Math.round((1 - Math.sqrt(L)) * 10)));
  return STEPS.map((step, i) => {
    if (i === at) return { step, hex: hex.toLowerCase(), base: true };
    if (i < at) return { step, hex: mix('#ffffff', hex, 0.08 + 0.92 * (i / at)) };
    const t = (i - at) / (STEPS.length - 1 - at);
    return { step, hex: mix(hex, '#0b0b14', 0.12 + 0.8 * t) };
  });
}
