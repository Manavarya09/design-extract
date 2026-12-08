// Reading a person's site for "Your brand", in the browser. One reader for the
// /brand page and the library's brand switch: a reading designlang already has
// on file (the gallery's static files) when there is one, else a fresh read
// from the API server, streamed stage by stage. Both give back the files of a
// designlang reading, keyed by file name, the same shape the CLI writes.
//
// What the library keeps of a fitted brand, and the last reading, live in the
// browser's storage under the keys below, so every page wears the brand.

import { parseBrand } from '../brands/parse.js';
import { apiFetch, paywallFrom, LIVE_API } from '../api.js';
import { slugOf } from './yours.js';

export const THEME_KEY = 'dl-library-theme';
export const BRAND_KEY = 'dl-library-brand';
export const READING_KEY = 'dl-brand-reading';

// The stages a read reports, in order, as a person would say them.
export const STAGES = [
  ['crawl', 'Opening your site in a real browser'],
  ['colors', 'Reading the colours'],
  ['typography', 'Reading the type'],
  ['spacing', 'Measuring the spacing'],
  ['shadows', 'Reading the shadows'],
  ['borders', 'Reading the corners'],
  ['components', 'Finding the components'],
  ['regions', 'Naming the parts of the page'],
  ['a11y', 'Checking the contrast'],
  ['score', 'Scoring the system'],
];

const find = (files, suffix) => Object.keys(files || {}).find((k) => k.endsWith(suffix));

// The brand in a reading's files, or null when the reading is too thin to use.
export function brandFromFiles(files, host) {
  const mdKey = find(files, '-design-language.md');
  if (!mdKey) return null;
  let tokens = null;
  const tKey = find(files, '-design-tokens.json');
  try { tokens = tKey ? JSON.parse(files[tKey]) : null; } catch { tokens = null; }
  try {
    const slug = String(host || mdKey.replace(/-design-language\.md$/, '')).replace(/\./g, '-');
    const b = parseBrand(slug, files[mdKey], tokens);
    return b && b.colors && (b.colors.roles.length || b.colors.neutrals.length) ? b : null;
  } catch {
    return null;
  }
}

// A reading on file for this site, or null.
export async function readOnFile(host) {
  const slug = slugOf(host);
  try {
    const md = await fetch(`/gallery/${slug}/${slug}-design-language.md`);
    if (!md.ok || !(md.headers.get('content-type') || '').includes('markdown')) return null;
    const files = { [`${slug}-design-language.md`]: await md.text() };
    const tokens = await fetch(`/gallery/${slug}/${slug}-design-tokens.json`);
    if (tokens.ok) files[`${slug}-design-tokens.json`] = await tokens.text();
    return files;
  } catch { return null; }
}

// A fresh read. `onStage(name)` hears each stage as the server reaches it.
// Throws an Error with a message fit to show when the site cannot be read.
export async function readLive(host, onStage = () => {}) {
  if (!LIVE_API) throw new Error(`Live reads are not switched on in this build. Run it in your terminal: npx designlang ${host}`);
  const url = `https://${host}`;
  let res;
  try {
    res = await apiFetch('/api/extract', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url }) });
  } catch {
    throw new Error('Could not reach designlang. Check your connection and try again.');
  }
  if (!res.ok) {
    const gated = await paywallFrom(res, url);
    if (gated) throw new Error(gated.error);
    const body = await res.json().catch(() => null);
    throw new Error(body?.error || 'That site could not be read. Check the address and try again.');
  }
  if (!res.body) throw new Error('This browser cannot read a streamed answer. Try another browser, or run npx designlang in your terminal.');
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';
  let files = null;
  const take = (line) => {
    let e;
    try { e = JSON.parse(line); } catch { return; }
    if (e.type === 'stage' && e.name) onStage(e.name);
    if (e.type === 'files' && e.files) files = e.files;
    if (e.type === 'error') throw new Error(e.error || 'That site could not be read.');
  };
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value;
    let nl;
    while ((nl = buffer.indexOf('\n')) !== -1) { const line = buffer.slice(0, nl).trim(); buffer = buffer.slice(nl + 1); if (line) take(line); }
  }
  if (buffer.trim()) take(buffer.trim());
  if (!find(files, '-design-language.md')) throw new Error('The reading came back empty. Try your home page address.');
  return files;
}

// What the library's previews need of a fitted brand (see lib/library/yours.js).
export const fittingOf = (t, host) => ({ host: t.host || host, vars: t.vars, colours: t.colours, shape: t.shape, fontNote: t.fontNote, adjusted: t.adjusted, checks: t.checks, readAt: t.readAt });

// Fit the whole library to a brand: the previews read these two keys.
export function fitLibrary(fitting) {
  try {
    window.localStorage.setItem(BRAND_KEY, JSON.stringify(fitting));
    window.localStorage.setItem(THEME_KEY, 'yours');
  } catch { /* storage is optional */ }
}

export function unfitLibrary() {
  try {
    window.localStorage.removeItem(BRAND_KEY);
    window.localStorage.removeItem(READING_KEY);
    if (window.localStorage.getItem(THEME_KEY) === 'yours') window.localStorage.removeItem(THEME_KEY);
  } catch { /* storage is optional */ }
}

// The last reading, kept so /brand shows it again. Every file when they fit in
// storage, else the two the page is built from.
export function keepReading(host, files) {
  const two = Object.fromEntries(Object.entries(files).filter(([k]) => /-design-(language\.md|tokens\.json)$/.test(k)));
  for (const kept of [files, two]) {
    try { window.localStorage.setItem(READING_KEY, JSON.stringify({ host, files: kept, at: Date.now() })); return; } catch { /* too big: try the two */ }
  }
}

export function keptReading() {
  try {
    const r = JSON.parse(window.localStorage.getItem(READING_KEY) || 'null');
    return r && r.host && r.files ? r : null;
  } catch { return null; }
}
