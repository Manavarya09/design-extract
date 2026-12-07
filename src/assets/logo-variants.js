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

// Where other companies' logos live on a page: logo walls, carousels of
// customers, case-study and promo cards, integrations.
const FOREIGN = /carousel|marquee|customer|partner|client|logosuite|logobar|logo-?wall|logo-?grid|logo-?cloud|case-?stud|testimonial|trusted|integration|sponsor|press|featured-in|tile|promo|media-gallery|card/;
// Things that are drawn like a logo but are controls or pictures.
const NOT_A_LOGO = /(^|[\s_-])(sign-?in|log-?in|sign-?up|cta|avatar|profile|thumbnail|search|hamburger)([\s_-]|$)|(^|[\s_-])button([\s_-]|$)/;
// A link the markup itself calls the home or logo link.
const HOME_HINT = /home-?link|homelink|logo-?link|logolink|brand-?link|site-?logo|global-?header__logo|header__logo/;

/**
 * Whether a candidate is the site's own logo: 'own', 'foreign' (a customer or
 * partner logo), 'control' (a button drawn as an svg), or 'maybe'.
 */
export function ownership(c, site = '') {
  const hint = String(c.hint || '').toLowerCase();
  const word = String(site || '').replace(/^www\./, '').split('.')[0].toLowerCase();
  const named = word.length > 2 && hint.includes(word);
  if (c.inHomeLink || HOME_HINT.test(hint)) return 'own';
  if (NOT_A_LOGO.test(hint)) return 'control';
  if (FOREIGN.test(hint)) return named && !/customer|partner|client|logosuite|logobar|carousel|marquee/.test(hint) ? 'maybe' : 'foreign';
  if (named) return 'own';
  if (c.zone === 'main') return 'foreign';
  return 'maybe';
}

function rank(c) {
  const vis = c.visible || {};
  return (c.score || 0)
    + (c.inHomeLink ? 2 : 0)
    + (c.zone === 'header' || c.zone === 'nav' ? 2 : c.zone === 'footer' ? -1 : c.zone === 'main' ? -2 : 0)
    + (c.owner === 'own' ? 4 : c.owner === 'foreign' ? -6 : c.owner === 'control' ? -8 : 0)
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
export function classifyLogos(candidates, { site = '' } = {}) {
  const notes = [];
  // Same content seen twice (header and footer) is one logo.
  const seen = new Map();
  let foreign = 0;
  for (const c0 of candidates.filter(hasContent)) {
    const c = { ...c0, owner: ownership(c0, site) };
    // Customer and partner logos, and buttons drawn as svg, are not this brand's logo.
    if (c.owner === 'foreign' || c.owner === 'control') { foreign++; continue; }
    const key = contentHash(c);
    const prev = seen.get(key);
    if (!prev) seen.set(key, { ...c, hash: key, seenIn: [c.zone] });
    else {
      prev.seenIn.push(c.zone);
      if (rank(c) > rank(prev)) Object.assign(prev, { ...c, hash: key, seenIn: prev.seenIn });
    }
  }
  const list = [...seen.values()];
  if (foreign) notes.push(`Left out ${foreign} logo${foreign === 1 ? '' : 's'} of other companies (customer and partner walls) or controls drawn as logos.`);
  if (!list.length) return { primary: null, dark: null, alternates: [], notes: [...notes, 'No logo was found.'], foreign };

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
  if (!dark && primary.tone !== 'light' && primary.tone !== 'adaptive') {
    const any = list.find((c) => c !== primary && c.owner === 'own' && c.tone === 'light' && similarAspect(c, primary));
    if (any) { dark = any; how = 'a light-toned logo of the same shape elsewhere on the page'; }
  }

  if (dark) { dark.role = 'dark'; dark.how = how; notes.push(`Dark variant: ${how}.`); }
  else if (primary.tone === 'adaptive') notes.push('The logo uses currentColor, so it follows the text colour in any theme.');
  else notes.push('No dark variant was found on the page; a reversed (white) version is generated in the logo kit.');

  // Other versions of the brand's own logo; an unattributed logo in the page body is left out.
  const alternates = list.filter((c) => c !== primary && c !== dark
    && (c.owner === 'own' || (c.zone !== 'main' && /logo|wordmark|brand/.test(String(c.hint || '').toLowerCase())))).slice(0, 4).map((c) => {
    const kind = c.rect ? logoKind(c.rect.w, c.rect.h) : 'lockup';
    c.role = c.zone === 'footer' ? 'footer' : kind === 'compact' ? 'mark' : 'alternate';
    return c;
  });
  return { primary, dark: dark || null, alternates, notes, foreign };
}
