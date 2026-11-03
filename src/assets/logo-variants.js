// Choose the primary logo and its light/dark variants from the candidates the
// collector found. Pure: works from what was measured (where each candidate
// shows in light and dark mode, its own colour tone, where it sits), never from
// file names alone, because "logo-dark.svg" can mean either a dark logo for
// light pages or the logo for dark mode.

import { createHash } from 'node:crypto';
import { logoKind } from './clear-space.js';

export function contentHash(c) {
  const h = createHash('sha1');
  if (c.svg) h.update(`svg:${c.svg}`);
  else if (c.bytes) h.update(c.bytes);
  else h.update(`src:${c.src || ''}`);
  return h.digest('hex').slice(0, 12);
}

const parentOf = (path) => String(path || '').split('>').slice(0, -1).join('>');
const hasContent = (c) => !!(c.svg || (c.bytes && c.bytes.length));

function rank(c) {
  const vis = c.visible || {};
  return (c.score || 0)
    + (c.inHomeLink ? 2 : 0)
    + (c.zone === 'header' || c.zone === 'nav' ? 2 : c.zone === 'footer' ? -1 : 0)
    + (vis.light ? 3 : 0)
    + (c.kind === 'svg' ? 0.5 : 0);
}

function aspectOf(c) {
  const r = c.rect;
  return r && r.h > 0 ? r.w / r.h : null;
}

function similarAspect(a, b) {
  const x = aspectOf(a);
  const y = aspectOf(b);
  return x && y ? Math.abs(x - y) / Math.max(x, y) < 0.3 : false;
}

/**
 * candidates: [{ id, kind, svg?, bytes?, src, tone, rect, zone, score, inHomeLink,
 *   domPath, visible: { light, dark }, darkSvg?, viaPicture? }]
 * Returns { primary, dark, alternates, notes }; each is a candidate with `role` set,
 * or null.
 */
export function classifyLogos(candidates) {
  const notes = [];
  // Same content seen twice (header and footer) is one logo.
  const seen = new Map();
  for (const c of candidates.filter(hasContent)) {
    const key = contentHash(c);
    const prev = seen.get(key);
    if (!prev) seen.set(key, { ...c, hash: key, seenIn: [c.zone] });
    else {
      prev.seenIn.push(c.zone);
      if (rank(c) > rank(prev)) Object.assign(prev, { ...c, hash: key, seenIn: prev.seenIn });
    }
  }
  const list = [...seen.values()];
  if (!list.length) return { primary: null, dark: null, alternates: [], notes: ['No logo was found.'] };

  list.sort((a, b) => rank(b) - rank(a));
  const primary = list.find((c) => c.visible?.light && !c.viaPicture) || list.find((c) => !c.viaPicture) || list[0];
  primary.role = 'primary';

  // 1. A candidate that shows only in dark mode.
  let dark = list.find((c) => c !== primary && c.visible?.dark && !c.visible?.light && similarAspect(c, primary));
  let how = dark ? 'shown only when the page is in dark mode' : null;

  // 2. A <picture> source for prefers-color-scheme: dark.
  if (!dark) {
    dark = list.find((c) => c !== primary && c.viaPicture === 'dark');
    if (dark) how = 'a <picture> source for dark mode';
  }

  // 3. The same element repainted by the page in dark mode.
  if (!dark && primary.darkSvg && primary.darkSvg !== primary.svg) {
    dark = { ...primary, id: `${primary.id}-dark`, svg: primary.darkSvg, tone: primary.darkTone || primary.tone, darkSvg: undefined, darkTone: undefined, hash: contentHash({ svg: primary.darkSvg }) };
    how = 'the same logo repainted by the page in dark mode';
  }

  // 4. A sibling in the same spot that is light-toned (made for dark backgrounds).
  if (!dark) {
    const sibling = list.find((c) => c !== primary && parentOf(c.domPath) === parentOf(primary.domPath) && similarAspect(c, primary) && c.tone === 'light' && primary.tone !== 'light');
    if (sibling) { dark = sibling; how = 'a light-toned logo beside the primary one'; }
  }

  // 5. Any light-toned logo of the same shape.
  if (!dark && primary.tone !== 'light') {
    const any = list.find((c) => c !== primary && c.tone === 'light' && similarAspect(c, primary));
    if (any) { dark = any; how = 'a light-toned logo of the same shape elsewhere on the page'; }
  }

  if (dark) { dark.role = 'dark'; dark.how = how; notes.push(`Dark variant: ${how}.`); }
  else if (primary.tone === 'adaptive') notes.push('The logo uses currentColor, so it follows the text colour in any theme.');
  else notes.push('No dark variant was found on the page; a reversed (white) version is generated in the logo kit.');

  const alternates = list.filter((c) => c !== primary && c !== dark).slice(0, 4).map((c) => {
    const kind = c.rect ? logoKind(c.rect.w, c.rect.h) : 'lockup';
    c.role = c.zone === 'footer' ? 'footer' : kind === 'compact' ? 'mark' : 'alternate';
    return c;
  });
  return { primary, dark: dark || null, alternates, notes };
}
