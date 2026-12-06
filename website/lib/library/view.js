// What the library pages need from the build: the themes for the tabs, and
// the measured readability of a section as table rows.

import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fittedThemes } from './registry.js';
import { getItem } from './catalog.js';

const WEB = existsSync(join(process.cwd(), 'app')) ? process.cwd() : join(process.cwd(), 'website');
const readability = JSON.parse(readFileSync(join(WEB, 'lib/library/readability.json'), 'utf8'));
export const sourceOf = (section) => readFileSync(join(WEB, section.file), 'utf8');

export function tabThemes() {
  return [
    ...fittedThemes().map((t) => ({ key: t.key, name: t.name, host: t.host, accent: t.colours.primary, fontNote: t.fontNote })),
    { key: 'none', name: 'Not fitted', host: null, accent: null, fontNote: 'System font' },
  ];
}

export const THRESHOLDS = readability.thresholds;

const cell = (m, min) => (m ? { text: `${m.ratio.toFixed(2)}:1`, ok: m.ratio >= min, sw: [m.fg, m.bg] } : { text: 'None here', ok: null });

export function readabilityRows(slug) {
  const byTheme = readability.sections[slug] || {};
  return tabThemes().filter((t) => byTheme[t.key]).map((t) => {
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
  const fitted = pages.flatMap(([, themes]) => Object.entries(themes).filter(([k]) => k !== 'none').map(([, m]) => m));
  const stock = pages.map(([, themes]) => themes.none).filter(Boolean);
  return {
    sections: pages.length,
    fittedChecks: fitted.length,
    fittedPass: fitted.filter((m) => m.pass).length,
    pieces: fitted.reduce((n, m) => n + m.pieces, 0),
    stockShort: stock.filter((m) => !m.pass).length,
  };
}
