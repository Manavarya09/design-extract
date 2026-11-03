// Font choices for a hosted re-theme, from Font intelligence (lib/fonts):
//
//   - the source family itself when it is on Google Fonts (free to use),
//   - otherwise the closest free family in the bundled Google Fonts catalogue
//     (rankAlternatives, by class and weights; there is no font file to
//     measure here, so the score says so),
//   - with the next/font/google facts (import name, variable or not, weights)
//     read from the font data Next ships, so the rewritten call is valid,
//   - and, for apps that are not on next/font, a size-adjusted fallback
//     @font-face (lib/fonts/adjust.js) so the swap does not move the layout.

import { createRequire } from 'node:module';
import { findFamily, googleCssUrl } from '../fonts/catalogue.js';
import { describeTarget, rankAlternatives } from '../fonts/similarity.js';
import { fitOverrides, metricsFromCatalogue, SYSTEM_FALLBACKS } from '../fonts/adjust.js';

const require = createRequire(import.meta.url);
let nextFonts = null;
function nextFontData() {
  if (nextFonts) return nextFonts;
  try { nextFonts = require('next/dist/compiled/@next/font/dist/google/font-data.json'); } catch { nextFonts = {}; }
  return nextFonts;
}

const GENERIC = { sans: 'ui-sans-serif, system-ui, sans-serif', heading: 'ui-sans-serif, system-ui, sans-serif', mono: 'ui-monospace, SFMono-Regular, Menlo, monospace', serif: 'ui-serif, Georgia, serif' };
const WANT_WEIGHTS = { sans: ['400', '500', '600', '700'], heading: ['500', '600', '700'], mono: ['400', '500'] };

/** next/font/google facts for a family, or null when Next does not know it. */
export function googleInfo(family, role = 'sans') {
  const data = nextFontData()[family];
  if (!data) return null;
  const variable = data.weights.includes('variable');
  const weights = variable ? null : WANT_WEIGHTS[role].filter((w) => data.weights.includes(w));
  return { importName: family.replace(/\s+/g, '_'), variable, weights: weights?.length ? weights : variable ? null : [data.weights.find((w) => w !== 'variable') || '400'] };
}

function fallbackFace(entry, cls) {
  const sys = SYSTEM_FALLBACKS[cls === 'mono' ? 'mono' : cls === 'serif' || cls === 'slab' ? 'serif' : 'sans'];
  const o = fitOverrides(metricsFromCatalogue(entry), sys);
  const name = `${entry.n} Fallback`;
  return {
    name,
    css: [
      `/* ${entry.n} fallback, sized to match it so text does not move while the font loads. */`,
      '@font-face {',
      `  font-family: "${name}";`,
      `  src: local("${sys.name}");`,
      `  size-adjust: ${o.sizeAdjust}%;`,
      `  ascent-override: ${o.ascentOverride}%;`,
      `  descent-override: ${o.descentOverride}%;`,
      `  line-gap-override: ${o.lineGapOverride}%;`,
      '}',
    ].join('\n'),
  };
}

function choice(source, entry, role, { same, score = null, note = null }) {
  const cls = entry.c === 'display' ? entry.s || 'sans' : entry.c;
  const fb = fallbackFace(entry, cls);
  const generic = role === 'mono' || cls === 'mono' ? GENERIC.mono : cls === 'serif' || cls === 'slab' ? GENERIC.serif : GENERIC.sans;
  const info = googleInfo(entry.n, role);
  return {
    source,
    family: entry.n,
    same,
    score,
    google: info ? { ...info, cssUrl: googleCssUrl(entry) } : { importName: null, variable: false, weights: null, cssUrl: googleCssUrl(entry) },
    stack: `"${entry.n}", "${fb.name}", ${generic}`,
    fallbackCss: fb.css,
    note,
  };
}

const SYSTEM_FONTS = {
  georgia: 'serif', 'times new roman': 'serif', times: 'serif', arial: 'sans', helvetica: 'sans', 'helvetica neue': 'sans',
  verdana: 'sans', tahoma: 'sans', 'segoe ui': 'sans', 'sf pro text': 'sans', 'sf pro display': 'sans', menlo: 'mono', 'courier new': 'mono', consolas: 'mono',
};

/** resolveFont(name, role) for planRetheme(). */
export function hostedFontResolver(name, role) {
  if (!name || !/^[A-Za-z0-9][A-Za-z0-9 _.-]{0,62}$/.test(name)) return null;
  // System fonts are on every device already: keep them, load nothing.
  const sys = SYSTEM_FONTS[name.toLowerCase()];
  if (sys) return { source: name, family: name, same: true, score: null, google: null, stack: `"${name}", ${GENERIC[sys]}`, fallbackCss: null, note: null };
  const own = findFamily(name);
  if (own) {
    return choice(name, own, role, { same: true });
  }
  const target = describeTarget({ family: name, weights: role === 'mono' ? ['400'] : ['400', '600'], classHint: role === 'mono' ? 'mono' : undefined });
  const [best] = rankAlternatives(target, { limit: 1 });
  if (!best) return null;
  const c = choice(name, best.entry, role, {
    same: false,
    score: null,      // only class and weights were compared, so no similarity number is claimed
    note: `${name} is not a free Google font, so ${best.entry.n} is used instead: the closest free ${best.class} family by style and weights (no font file was measured, so check it by eye).`,
  });
  return c;
}
