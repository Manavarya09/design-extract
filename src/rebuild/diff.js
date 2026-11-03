// Compare a rebuilt system with a snapshot of the live site: how much of what
// the site really uses does the system cover, and what is left over.
// Colours are matched in OKLab (deltaE 100 x distance; 1 is about one
// just-noticeable difference), lengths by exact value.

import { deltaE } from '../snapshot/color.js';
import { hexToOklch, hueDistance, round } from './color.js';
import { STEPS } from './ramp.js';

export const COLOR_MATCH_DE = 3;

function systemColors(system) {
  const out = [];
  const c = system.primitives.color;
  for (const g of Object.keys(c)) {
    if (g === 'base') continue;
    for (const s of STEPS) out.push({ token: `color.${g}.${s}`, hex: c[g][String(s)] });
  }
  out.push({ token: 'color.base.white', hex: c.base.white });
  return out;
}

const pxList = (obj) => Object.values(obj).map((v) => parseFloat(v)).filter(Number.isFinite);

export function diffSystemAgainstSnapshot(system, snapshot) {
  const snap = snapshot || {};
  const palette = systemColors(system);

  const live = (snap.colors || []).filter((c) => /^#[0-9a-f]{6}$/i.test(c.hex || ''));
  let covered = 0;
  let total = 0;
  const matched = [];
  const off = [];
  for (const c of live) {
    const w = (c.share || 0) + 0.001;
    total += w;
    let best = null;
    for (const p of palette) {
      const d = deltaE(c.hex, p.hex);
      if (!best || d < best.d) best = { token: p.token, hex: p.hex, d };
    }
    const row = { hex: c.hex.toLowerCase(), share: c.share || 0, nearest: best?.token || null, nearestHex: best?.hex || null, deltaE: best ? round(best.d, 2) : null };
    if (best && best.d <= COLOR_MATCH_DE) { covered += w; matched.push(row); } else off.push(row);
  }

  const lengths = (liveList, ladder) => {
    const list = (liveList || []).filter(Number.isFinite);
    const onScale = list.filter((v) => ladder.includes(v));
    return {
      total: list.length, onScale: onScale.length,
      off: list.filter((v) => !ladder.includes(v)).map((v) => ({ value: v, nearest: ladder.reduce((b, x) => (Math.abs(x - v) < Math.abs(b - v) ? x : b), ladder[0]) })),
    };
  };
  const spacing = lengths(snap.spacing?.scale, pxList(system.primitives.space));
  const type = lengths(snap.sizes, pxList(system.primitives.fontSize));
  const radius = lengths(snap.radii, pxList(system.primitives.radius));

  // Brand drift: the live primary against the system's brand hue.
  let brand = null;
  const livePrimary = snap.roles?.primary ? hexToOklch(snap.roles.primary) : null;
  const sysBrand = system.resolved.light.primary ? hexToOklch(system.resolved.light.primary) : null;
  if (livePrimary && sysBrand) {
    brand = {
      live: snap.roles.primary.toLowerCase(),
      system: system.resolved.light.primary,
      hueShift: livePrimary.C < 0.02 || sysBrand.C < 0.02 ? 0 : round(hueDistance(livePrimary.h, sysBrand.h), 1),
      deltaE: round(deltaE(snap.roles.primary, system.resolved.light.primary), 2),
    };
  }

  const colorCoverage = total ? covered / total : 1;
  const lengthCover = (x) => (x.total ? x.onScale / x.total : 1);
  const score = Math.round(100 * (0.5 * colorCoverage + 0.2 * lengthCover(spacing) + 0.2 * lengthCover(type) + 0.1 * lengthCover(radius)));
  return {
    score,
    colors: { coverage: round(colorCoverage, 3), matched: matched.length, off: off.sort((a, b) => b.share - a.share).slice(0, 20), liveCount: live.length },
    spacing, type, radius, brand,
    snapshot: { url: snap.finalUrl || snap.url || null, capturedAt: snap.capturedAt || null },
  };
}
