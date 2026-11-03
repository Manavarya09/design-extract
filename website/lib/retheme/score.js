// Brand match: how close a rendered page is to the source site's design,
// 0 to 100, from three measured parts.
//
//   palette  the screenshot, averaged into 24x16 blocks with the Verified Clone
//            kit's block sampler (kit/fidelity.js). Half is coverage: each block
//            scored by its OKLab distance to the nearest colour of the source
//            palette, on the kit's perceptual scale (0 at 25 dE). Half is the
//            page's dominant block colour against the source's background, so
//            a light page cannot pass for a dark site through its text colour.
//   type     share of the page's text (by characters) whose CSS font-family
//            asks for the source font, or the free alternative chosen for it
//            (an alternative counts 85%: it is close, not the same)
//   shape    buttons, inputs and cards: their computed corner radius against
//            the source's radius for that kind (pill stays pill)
//
//   score = 0.5 palette + 0.25 type + 0.25 shape
//
// It is a measurement of this render against the source's tokens, not a
// judgement of taste. The parts are reported with the score.

import { blocks } from '../kit/fidelity.js';
import { deltaE } from '../../../src/snapshot/color.js';

export const WEIGHTS = { palette: 0.5, type: 0.25, shape: 0.25 };
const clamp01 = (n) => Math.max(0, Math.min(1, n));

/** Runs in the page: the text fonts and the shapes. Serialisable, no closures. */
export function measureInPage() {
  const first = (ff) => String(ff || '').split(',')[0].trim().replace(/^["']|["']$/g, '');
  const texts = new Map();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n = 0;
  while (walker.nextNode() && n < 4000) {
    const node = walker.currentNode;
    const t = node.textContent.trim();
    if (!t || !node.parentElement) continue;
    const st = getComputedStyle(node.parentElement);
    if (st.visibility === 'hidden' || st.display === 'none') continue;
    const fam = first(st.fontFamily);
    texts.set(fam, (texts.get(fam) || 0) + t.length);
    n++;
  }
  const shapes = [];
  const add = (kind, el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 8 || r.height < 8) return;
    const st = getComputedStyle(el);
    shapes.push({ kind, radius: parseFloat(st.borderTopLeftRadius) || 0, h: Math.round(r.height) });
  };
  document.querySelectorAll('button, [data-slot="button"], a.button, .btn, [role="button"]').forEach((el) => add('button', el));
  document.querySelectorAll('input:not([type=checkbox]):not([type=radio]), textarea, [data-slot="input"]').forEach((el) => add('input', el));
  document.querySelectorAll('[data-slot="card"], .card, article').forEach((el) => add('card', el));
  return { texts: [...texts].map(([family, chars]) => ({ family, chars })), shapes: shapes.slice(0, 200) };
}

const normFamily = (f) => String(f || '').toLowerCase().replace(/^__/, '').replace(/_[0-9a-f]{4,}$/, '').replace(/_/g, ' ').replace(/\s+(fallback|variable)$/, '').trim();

/**
 * brandMatch({ png, measures, theme, fonts }) -> { score, palette, type, shape, notes }
 *   theme  publicTheme() of the plan (palette, radius, componentRadius, fonts)
 *   fonts  plan.fonts ({ sans: { source, family, same } })
 */
export async function brandMatch({ png, measures, theme, fonts = {} }) {
  const notes = [];
  // palette
  const palette = (theme.palette || []).map((p) => p.hex);
  let paletteScore = null;
  if (png && palette.length) {
    const cells = await blocks(png, 24, 16);
    let sum = 0;
    for (const hex of cells) sum += clamp01(1 - Math.min(...palette.map((p) => deltaE(hex, p))) / 25);
    const coverage = sum / cells.length;
    // The page's dominant colour must be the site's background (palette[0]),
    // or a white page would match a dark site through its white text colour.
    const counts = new Map();
    for (const hex of cells) counts.set(hex, (counts.get(hex) || 0) + 1);
    const dominant = [...counts].sort((a, b) => b[1] - a[1])[0][0];
    const bgMatch = clamp01(1 - deltaE(dominant, palette[0]) / 25);
    paletteScore = 0.5 * bgMatch + 0.5 * coverage;
  }

  // type
  const want = new Map();
  for (const f of Object.values(fonts)) {
    if (!f) continue;
    want.set(normFamily(f.source), 1);
    if (f.family && normFamily(f.family) !== normFamily(f.source)) want.set(normFamily(f.family), 0.85);
  }
  if (!want.size && theme.fonts?.sans) want.set(normFamily(theme.fonts.sans), 1);
  let typeScore = null;
  const texts = measures?.texts || [];
  const total = texts.reduce((s, t) => s + t.chars, 0);
  if (total && want.size) {
    typeScore = texts.reduce((s, t) => s + t.chars * (want.get(normFamily(t.family)) || 0), 0) / total;
  } else if (!total) notes.push('No text was found to check the font.');

  // shape
  const cr = theme.componentRadius || {};
  const r = theme.radius;
  const target = { button: cr.pill ? 999 : (cr.button ?? r - 2), input: cr.input ?? r - 2, card: cr.card ?? r + 4 };
  const parts = [];
  for (const s of measures?.shapes || []) {
    const t = target[s.kind];
    if (t == null) continue;
    if (t >= 999) parts.push(s.radius >= s.h / 2 - 1 ? 1 : clamp01(s.radius / (s.h / 2)));
    else {
      const got = Math.min(s.radius, s.h / 2);
      parts.push(clamp01(1 - Math.abs(got - t) / Math.max(6, t)));
    }
  }
  const shapeScore = parts.length ? parts.reduce((a, b) => a + b, 0) / parts.length : null;
  if (!parts.length) notes.push('No buttons, inputs or cards were found to check the shape.');

  // Missing parts are left out and the weights re-normalised.
  const got = [['palette', paletteScore], ['type', typeScore], ['shape', shapeScore]].filter(([, v]) => v != null);
  const wsum = got.reduce((s, [k]) => s + WEIGHTS[k], 0);
  const score = wsum ? Math.round((100 * got.reduce((s, [k, v]) => s + WEIGHTS[k] * v, 0)) / wsum) : null;
  const pct = (v) => (v == null ? null : Math.round(v * 100));
  const families = [...texts].sort((a, b) => b.chars - a.chars).slice(0, 3).map((t) => String(t.family).slice(0, 60));
  return { score, palette: pct(paletteScore), type: pct(typeScore), shape: pct(shapeScore), families, notes };
}
