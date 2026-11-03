// Colour values in whatever form the repo already writes them.
//
// A theme file is read by code we do not see: shadcn v3 wraps its variables
// in hsl(var(--x)), v4 reads them as whole oklch() colours, a plain stylesheet
// may use hex. Writing a new value in the same form as the old one is what
// keeps that code working, so every replacement goes through formatLike().

import { hexToOklch, parseHex } from '../rebuild/color.js';

const r = (n, d) => {
  const f = 10 ** d;
  return String(Math.round(n * f) / f);
};

export function hexToHsl(hex) {
  const rgb = parseHex(hex);
  if (!rgb) return null;
  const [R, G, B] = rgb.map((v) => v / 255);
  const max = Math.max(R, G, B);
  const min = Math.min(R, G, B);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === R) h = ((G - B) / d + (G < B ? 6 : 0)) * 60;
    else if (max === G) h = ((B - R) / d + 2) * 60;
    else h = ((R - G) / d + 4) * 60;
  }
  return { h, s: s * 100, l: l * 100 };
}

export function oklchString(hex, alpha = null) {
  const o = hexToOklch(hex);
  if (!o) return null;
  const C = o.C < 0.0005 ? 0 : o.C;
  const h = C === 0 ? 0 : o.h;
  const a = alpha != null && alpha < 1 ? ` / ${r(alpha * 100, 0)}%` : '';
  return `oklch(${r(o.L, 3)} ${r(C, 3)} ${r(h, 1)}${a})`;
}

/** What form a colour value is written in. */
export function colorFormat(value) {
  const v = String(value ?? '').trim().toLowerCase();
  if (/^oklch\(/.test(v)) return 'oklch';
  if (/^#[0-9a-f]{3,8}$/.test(v)) return 'hex';
  if (/^hsla?\(/.test(v)) return 'hsl';
  if (/^rgba?\(/.test(v)) return 'rgb';
  // shadcn v3: "222.2 84% 4.9%" (read as hsl(var(--x)))
  if (/^-?[\d.]+(deg)?\s+[\d.]+%\s+[\d.]+%(\s*\/\s*[\d.]+%?)?$/.test(v)) return 'hsl-channels';
  // Tailwind's rgb channel style: "15 23 42"
  if (/^\d{1,3}\s+\d{1,3}\s+\d{1,3}$/.test(v)) return 'rgb-channels';
  if (/^oklab\(|^lab\(|^lch\(|^color\(/.test(v)) return 'oklch';
  return null;
}

export const isColorValue = (value) => colorFormat(value) != null;

/** Write `hex` in the same form as `like`. Unknown forms fall back to oklch. */
export function formatLike(hex, like, { alpha = null } = {}) {
  const fmt = colorFormat(like) || 'oklch';
  const rgb = parseHex(hex);
  if (!rgb) return null;
  switch (fmt) {
    case 'hex':
      return alpha != null && alpha < 1 ? `${hex}${Math.round(alpha * 255).toString(16).padStart(2, '0')}` : hex;
    case 'hsl': {
      const { h, s, l } = hexToHsl(hex);
      return alpha != null && alpha < 1 ? `hsl(${r(h, 1)} ${r(s, 1)}% ${r(l, 1)}% / ${r(alpha, 2)})` : `hsl(${r(h, 1)} ${r(s, 1)}% ${r(l, 1)}%)`;
    }
    case 'hsl-channels': {
      const { h, s, l } = hexToHsl(hex);
      return `${r(h, 1)} ${r(s, 1)}% ${r(l, 1)}%`;
    }
    case 'rgb':
      return alpha != null && alpha < 1 ? `rgb(${rgb.join(' ')} / ${r(alpha, 2)})` : `rgb(${rgb.join(' ')})`;
    case 'rgb-channels':
      return rgb.join(' ');
    default:
      return oklchString(hex, alpha);
  }
}

/** Two values that mean the same colour (so nothing needs to change). */
export function sameValue(a, b) {
  return String(a).replace(/\s+/g, ' ').trim().toLowerCase() === String(b).replace(/\s+/g, ' ').trim().toLowerCase();
}

/** Relative luminance of a hex colour, 0 to 1. */
export function luminance(hex) {
  const rgb = parseHex(hex);
  if (!rgb) return null;
  const ch = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

// Parse a colour the repo wrote, back to hex, for the "before" preview and the
// cleanup step. Handles hex, rgb(), hsl(), hsl channels and oklch().
export function toHex(value) {
  const v = String(value ?? '').trim().toLowerCase();
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(v);
  if (hex) {
    let h = hex[1];
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    return `#${h.slice(0, 6)}`;
  }
  const nums = (s) => (s.match(/-?[\d.]+%?/g) || []).map((x) => x);
  const fmt = colorFormat(v);
  const hsl = (h, s, l) => {
    s /= 100; l /= 100;
    const k = (n) => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return `#${[f(0), f(8), f(4)].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('')}`;
  };
  if (fmt === 'hsl' || fmt === 'hsl-channels') {
    const [h, s, l] = nums(v.replace(/^hsla?\(/, '')).map(parseFloat);
    if ([h, s, l].every(Number.isFinite)) return hsl(h, s, l);
  }
  if (fmt === 'rgb' || fmt === 'rgb-channels') {
    const [R, G, B] = nums(v.replace(/^rgba?\(/, '')).map((x) => (x.endsWith('%') ? parseFloat(x) * 2.55 : parseFloat(x)));
    if ([R, G, B].every(Number.isFinite)) return `#${[R, G, B].map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('')}`;
  }
  if (/^oklch\(/.test(v)) {
    const parts = nums(v.slice(6));
    let L = parseFloat(parts[0]);
    if (parts[0]?.endsWith('%')) L /= 100;
    const C = parseFloat(parts[1]);
    const h = parseFloat(parts[2] ?? '0');
    if ([L, C, h].every(Number.isFinite)) return oklchToHexSafe(L, C, h);
  }
  return null;
}

function oklchToHexSafe(L, C, h) {
  const a = C * Math.cos((h * Math.PI) / 180);
  const b = C * Math.sin((h * Math.PI) / 180);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ ** 3; const m = m_ ** 3; const s = s_ ** 3;
  const lin = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  const enc = (v) => {
    const c = Math.max(0, Math.min(1, v));
    return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
  };
  return `#${lin.map((v) => Math.round(enc(v) * 255).toString(16).padStart(2, '0')).join('')}`;
}
