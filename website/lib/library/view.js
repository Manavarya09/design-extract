// What the library pages need from the build: the themes for the tabs, and
// the measured readability of a section as table rows.

import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fittedThemes } from './registry.js';
import { getItem } from './catalog.js';

const WEB = existsSync(join(process.cwd(), 'app')) ? process.cwd() : join(process.cwd(), 'website');
const readability = JSON.parse(readFileSync(join(WEB, 'lib/library/readability.json'), 'utf8'));
export const sourceOf = (section) => readFileSync(join(WEB, section.file), 'utf8');

/** Where the shadcn CLI writes an item in someone's project. */
export function installedFileOf(s) {
  if (s.kind === 'app') return `components/mobile/${s.id}.tsx`;
  if (s.kind === 'motion') return `components/motion/${s.id}.tsx`;
  if (s.kind === 'ui') return `components/designlang/${s.slug}.tsx`;
  return s.file.replace('registry/', 'components/');
}

/** The source of an item's demo (how the preview uses it), or '' when it has none. */
export function demoSourceOf(s) {
  const guess = s.demo || s.file.replace(/\/([^/]+)$/, '/demos/$1');
  try { return readFileSync(join(WEB, guess), 'utf8'); } catch { return ''; }
}

// The switch above the previews. Nothing is fitted until a visitor connects
// their own site ("Your brand", fitted in the browser by lib/library/yours.js).
// kind 'fx' opens on designlang's own dark stage; kind 'app' offers the same
// colours as the phone's dark appearance.
export function tabThemes(kind) {
  return [
    ...(kind === 'fx' || kind === 'motion' ? [{ key: 'dl', name: 'designlang', host: 'designlang dark', accent: '#e02424', fontNote: 'Inter' }] : []),
    { key: 'none', name: 'Not fitted', host: null, accent: null, fontNote: 'System font' },
    ...(kind === 'app' ? [{ key: 'dl', name: 'Dark', host: 'designlang dark', accent: '#e02424', fontNote: 'Inter' }] : []),
    { key: 'yours', name: 'Your brand', host: null, accent: null, fontNote: null },
  ];
}

// The three example fittings stay built and measured (they are what the pack's
// install commands apply), and the readability table still reports them.
const measured = (kind) => [
  ...(kind === 'fx' || kind === 'motion' ? [{ key: 'dl', host: 'designlang dark' }] : []),
  ...fittedThemes().map((t) => ({ key: t.key, host: t.host })),
  ...(kind === 'app' ? [{ key: 'dl', host: 'designlang dark' }] : []),
  { key: 'none', host: null },
];

export const THRESHOLDS = readability.thresholds;

const cell = (m, min) => (m ? { text: `${m.ratio.toFixed(2)}:1`, ok: m.ratio >= min, sw: [m.fg, m.bg] } : { text: 'None here', ok: null });

export function readabilityRows(slug) {
  const byTheme = readability.sections[slug] || {};
  return measured(getItem(slug)?.kind).filter((t) => byTheme[t.key]).map((t) => {
    const m = byTheme[t.key];
    return {
      key: t.key,
      label: t.host || 'Not fitted',
      pass: m.pass,
      cells: [cell(m.text, THRESHOLDS.text), cell(m.largeText, THRESHOLDS.largeText), cell(m.button, THRESHOLDS.button), cell(m.field, THRESHOLDS.field), { text: m.fits360 ? 'Yes' : 'No', ok: m.fits360 }],
    };
  });
}

export function readabilitySummary(kind) {
  // kind: 'section' or 'ui' counts only those pages; left out, all of them.
  const pages = Object.entries(readability.sections).filter(([slug]) => slug !== 'all' && (!kind || getItem(slug)?.kind === kind));
  const fitted = pages.flatMap(([, themes]) => Object.entries(themes).filter(([k]) => k !== 'none' && k !== 'dl').map(([, m]) => m));
  const stock = pages.map(([, themes]) => themes.none).filter(Boolean);
  return {
    sections: pages.length,
    fittedChecks: fitted.length,
    fittedPass: fitted.filter((m) => m.pass).length,
    pieces: fitted.reduce((n, m) => n + m.pieces, 0),
    stockShort: stock.filter((m) => !m.pass).length,
  };
}

// The colours a control's swatches show, for each theme a preview can wear.
// The stock values are the ones scripts/library-shared.mjs writes.
const STOCK = { primary: 'oklch(0.205 0 0)', 'primary-foreground': 'oklch(0.985 0 0)', foreground: 'oklch(0.145 0 0)', background: 'oklch(1 0 0)', card: 'oklch(1 0 0)', 'muted-foreground': 'oklch(0.556 0 0)', border: 'oklch(0.922 0 0)', input: 'oklch(0.922 0 0)', ring: 'oklch(0.708 0 0)' };
const asVars = (colours) => Object.fromEntries(Object.entries(colours).map(([k, v]) => [`--${k}`, v]));
export function themePalettes() {
  const DL = { primary: '#e02424', 'primary-foreground': '#ffffff', foreground: '#f5f5f4', background: '#000000', card: '#111113', 'muted-foreground': '#a8a8b3', border: '#26262b', input: '#6b6b78', ring: '#f5efe6' };
  return { ...Object.fromEntries(fittedThemes().map((t) => [t.key, asVars(t.colours)])), none: asVars(STOCK), dl: asVars(DL) };
}

// The picture a card shows: its version (for the address) and size.
const POSTERS = JSON.parse(readFileSync(join(WEB, 'lib/library/posters.json'), 'utf8'));
export const posterOf = (slug) => (POSTERS[slug] ? { v: POSTERS[slug].v, w: POSTERS[slug].w, h: POSTERS[slug].h } : null);

// What an item's stage loads first: the stylesheet, and for an effect or a
// motion its script files, as addresses on the site.
export function preloadsOf(slug) {
  const html = existsSync(join(WEB, `public/library-preview/${slug}.html`)) ? readFileSync(join(WEB, `public/library-preview/${slug}.html`), 'utf8') : '';
  const css = html.match(/href="(preview\.css\?v=[0-9a-f]+)"/);
  return { css: css ? `/library-preview/${css[1]}` : null, modules: (POSTERS[slug]?.modules || []).map((m) => `/library-preview/${m}`) };
}
