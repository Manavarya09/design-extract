// The Design Index entries read at build time, for the entry pages, the
// sitemap and the JSON-LD. Every value here is a measurement in
// public/index-data/<domain>.json; nothing is inferred beyond it.

import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const WEB = existsSync(join(process.cwd(), 'app')) ? process.cwd() : join(process.cwd(), 'website');
const DOMAIN = /^[a-z0-9.-]+$/;

let cache = null;

// [{ domain, primary, band }] in index order, only safe domain names.
export function indexList() {
  try {
    return JSON.parse(readFileSync(join(WEB, 'data', 'launch', 'index-list.json'), 'utf8')).filter((e) => DOMAIN.test(e.domain));
  } catch {
    return [];
  }
}

export function indexEntry(domain) {
  if (!DOMAIN.test(domain)) return null;
  try { return JSON.parse(readFileSync(join(WEB, 'public', 'index-data', `${domain}.json`), 'utf8')); } catch { return null; }
}

// Every entry, read once per build process.
export function allEntries() {
  if (cache) return cache;
  cache = indexList().map((e) => indexEntry(e.domain)).filter(Boolean);
  return cache;
}

const firstFont = (e) => (e.fonts && e.fonts[0]) || null;

// Other sites linked from an entry page: up to `n` that render the same first
// font, then the entries next to it in the index, so every entry is reachable
// from other entries and not only from the sitemap.
export function relatedEntries(domain, { n = 8 } = {}) {
  const all = allEntries();
  const i = all.findIndex((e) => e.domain === domain);
  if (i === -1) return { sameFont: [], nearby: [] };
  const font = firstFont(all[i]);
  const sameFont = font ? all.filter((e) => e.domain !== domain && firstFont(e) === font).slice(0, n) : [];
  const taken = new Set([domain, ...sameFont.map((e) => e.domain)]);
  const nearby = [];
  for (let step = 1; nearby.length < n && step < all.length; step++) {
    for (const j of [i + step, i - step]) {
      const e = all[(j + all.length) % all.length];
      if (e && !taken.has(e.domain) && nearby.length < n) { nearby.push(e); taken.add(e.domain); }
    }
  }
  return { font, sameFont, nearby };
}

// "1 March 2026" from "2026-03-01"; null when there is no valid date.
export function readDate(e) {
  if (!e?.readAt || Number.isNaN(Date.parse(e.readAt))) return null;
  return new Date(`${e.readAt}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

// Title and description of an entry page, kept to search lengths.
export function entryMeta(domain, e) {
  const title = `${domain} design system: colours, fonts, spacing`;
  const fonts = (e.fonts || []).slice(0, 2).join(' and ') || 'system fonts';
  const parts = [
    e.colors?.primary ? `primary ${e.colors.primary}` : null,
    fonts,
    e.spacingBase ? `a ${e.spacingBase}px spacing base` : null,
  ].filter(Boolean).join(', ');
  let description = `The measured design system of ${domain}: ${parts}. Read in a real browser${e.readAt ? ` on ${e.readAt}` : ''}.`;
  if (description.length > 160) description = `The measured design system of ${domain}: ${parts}.`;
  if (description.length > 160) description = `${description.slice(0, 157).replace(/[ ,]+\S*$/, '')}…`;
  return { title, description };
}

// One plain sentence per entry, built only from the measurements.
export function entrySummary(domain, e) {
  const bits = [];
  const fonts = e.fonts || [];
  if (fonts.length) bits.push(`${domain} sets its text in ${fonts.length === 1 ? fonts[0] : `${fonts.slice(0, -1).join(', ')} and ${fonts.at(-1)}`}`);
  else bits.push(`${domain} uses the system font, with no web fonts`);
  if (e.colors?.primary) bits.push(`its primary colour is ${e.colors.primary}`);
  if (e.typeScale?.length) bits.push(`the type scale has ${e.typeScale.length} sizes from ${Math.min(...e.typeScale)}px to ${Math.max(...e.typeScale)}px`);
  if (e.spacingBase) bits.push(`spacing follows a ${e.spacingBase}px base`);
  const s = bits.length > 1 ? `${bits.slice(0, -1).join(', ')} and ${bits.at(-1)}.` : `${bits[0]}.`;
  return s;
}
