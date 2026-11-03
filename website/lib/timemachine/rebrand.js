// Rebrand detection between two consecutive captures. Pure.
//
// A rebrand is a change in how the site looks that goes past a tweak: the
// brand colour moved a long way or the palette was replaced, the typeface
// changed, or the logo area looks different. Each signal scores 0 to 2:
//
//   palette  primary colour shift (OKLab dE) >= 25 -> 2, >= 12 -> 1
//            share-weighted palette overlap < 0.35 -> 2, < 0.6 -> 1
//            a light/dark background flip (dE >= 40) -> 1
//   type     heading family changed -> 2, body family changed -> 1 (max 2)
//   logo     header-left fingerprint distance >= 22 of 64 bits -> 1
//
// A capture is a rebrand at 2 points or more ("high" confidence at 4). The
// logo alone never decides: a header relayout moves that fingerprint too.
// Captures the archive replayed badly (no stylesheet) are never compared.

import { deltaE, matchColors } from '../../../src/snapshot/index.js';

export const THRESHOLDS = {
  primaryStrong: 25, primaryMedium: 12,
  overlapStrong: 0.35, overlapMedium: 0.6,
  backgroundFlip: 40,
  logoBits: 22,
  flag: 2, high: 4,
};

const GENERIC = new Set([
  'serif', 'sans-serif', 'monospace', 'system-ui', 'ui-sans-serif', 'ui-serif', 'ui-monospace', 'cursive', 'fantasy',
  'times', 'times new roman', 'arial', 'helvetica', 'courier new', 'courier', 'georgia', 'verdana', 'tahoma',
  'segoe ui', 'roboto', '-apple-system', 'blinkmacsystemfont',
]);
const DEFAULT_ONLY = new Set(['times new roman', 'times', 'serif', 'courier new', 'courier', 'monospace']);

const key = (f) => String(f || '').toLowerCase().replace(/["']/g, '').trim();

// "Partial" when the archive probably served the page without its styles: no
// brand colour, almost no colours, and only the browser's default faces.
export function captureQuality(c) {
  const colors = c?.colors || [];
  const fonts = (c?.fonts || []).map((f) => key(f.family)).filter(Boolean);
  const unstyledFonts = fonts.length === 0 || fonts.every((f) => DEFAULT_ONLY.has(f));
  if (colors.length <= 2 && unstyledFonts && !c?.roles?.primary) return 'partial';
  return 'ok';
}

export function hamming(a, b) {
  if (!a || !b || a.length !== b.length) return null;
  let bits = 0;
  for (let i = 0; i < a.length; i++) {
    let x = parseInt(a[i], 16) ^ parseInt(b[i], 16);
    while (x) { bits += x & 1; x >>= 1; }
  }
  return bits;
}

function chromatic(c) {
  // The most saturated of the top colours, for sites that name no primary.
  let best = null;
  for (const col of (c.colors || []).slice(0, 8)) {
    const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(col.hex || '');
    if (!m) continue;
    const [r, g, b] = [m[1], m[2], m[3]].map((h) => parseInt(h, 16));
    const sat = Math.max(r, g, b) - Math.min(r, g, b);
    if (sat > 40 && (!best || (col.share || 0) > (best.share || 0))) best = col;
  }
  return best?.hex || null;
}

function paletteSignal(prev, cur) {
  const reasons = [];
  let points = 0;
  const pa = prev.roles?.primary || chromatic(prev);
  const pb = cur.roles?.primary || chromatic(cur);
  if (pa && pb) {
    const de = deltaE(pa, pb);
    if (de >= THRESHOLDS.primaryStrong) {
      points = 2;
      reasons.push(`Brand colour moved from ${pa} to ${pb}`);
    } else if (de >= THRESHOLDS.primaryMedium) {
      points = 1;
      reasons.push(`Brand colour shifted from ${pa} to ${pb}`);
    }
  }

  const a = (prev.colors || []).slice(0, 10);
  const b = (cur.colors || []).slice(0, 10);
  if (a.length >= 3 && b.length >= 3) {
    const { matches } = matchColors(a, b, { maxDe: 10, get: (c) => c.hex });
    const total = b.reduce((n, c) => n + (c.share || 0.005) + 0.005, 0);
    const kept = matches.reduce((n, m) => n + (m.b.share || 0.005) + 0.005, 0);
    const overlap = total ? kept / total : 1;
    const op = overlap < THRESHOLDS.overlapStrong ? 2 : overlap < THRESHOLDS.overlapMedium ? 1 : 0;
    if (op > points) {
      points = op;
      reasons.length = 0;
      reasons.push(`Palette largely replaced (${Math.round(overlap * 100)}% of the colours carried over)`);
    }
  }

  if (prev.roles?.background && cur.roles?.background
      && deltaE(prev.roles.background, cur.roles.background) >= THRESHOLDS.backgroundFlip) {
    points += 1;
    reasons.push('Page background flipped between light and dark');
  }
  return { points: Math.min(2, points), reasons };
}

function typeSignal(prev, cur) {
  const reasons = [];
  let points = 0;
  const h1 = key(prev.roles?.fontHeading), h2 = key(cur.roles?.fontHeading);
  const b1 = key(prev.roles?.fontBody), b2 = key(cur.roles?.fontBody);
  // A move between two generic system faces is the platform default shifting, not a brand choice.
  const brandish = (a, b) => a && b && a !== b && !(GENERIC.has(a) && GENERIC.has(b));
  if (brandish(h1, h2)) {
    points += 2;
    reasons.push(`Heading typeface changed from ${prev.roles.fontHeading} to ${cur.roles.fontHeading}`);
  } else if (brandish(b1, b2)) {
    points += 1;
    reasons.push(`Body typeface changed from ${prev.roles.fontBody} to ${cur.roles.fontBody}`);
  }
  return { points: Math.min(2, points), reasons };
}

function logoSignal(prev, cur) {
  const d = hamming(prev.logo, cur.logo);
  if (d != null && d >= THRESHOLDS.logoBits) return { points: 1, reasons: ['Logo area looks different'], distance: d };
  return { points: 0, reasons: [], distance: d };
}

/**
 * Compare a capture with the one before it. Both are compact views:
 *   { roles, colors: [{ hex, share }], fonts: [{ family }], logo }
 * Returns null when it is no rebrand, else
 *   { confidence: 'high' | 'medium', points, signals: ['palette', ...], reasons: [...], headline }
 */
export function detectRebrand(prev, cur) {
  if (!prev || !cur) return null;
  if (captureQuality(prev) === 'partial' || captureQuality(cur) === 'partial') return null;
  const palette = paletteSignal(prev, cur);
  const type = typeSignal(prev, cur);
  const logo = logoSignal(prev, cur);
  const points = palette.points + type.points + logo.points;
  if (points < THRESHOLDS.flag) return null;
  const signals = [];
  if (palette.points) signals.push('palette');
  if (type.points) signals.push('type');
  if (logo.points) signals.push('logo');
  const reasons = [...palette.reasons, ...type.reasons, ...logo.reasons];
  return {
    confidence: points >= THRESHOLDS.high ? 'high' : 'medium',
    points,
    signals,
    reasons,
    headline: headlineFor(signals),
  };
}

function headlineFor(signals) {
  if (signals.length >= 3) return 'Full rebrand';
  if (signals.includes('palette') && signals.includes('type')) return 'New colours and typeface';
  if (signals.includes('palette') && signals.includes('logo')) return 'New colours and logo';
  if (signals.includes('type') && signals.includes('logo')) return 'New typeface and logo';
  if (signals.includes('palette')) return 'New palette';
  if (signals.includes('type')) return 'New typeface';
  return 'New logo';
}
