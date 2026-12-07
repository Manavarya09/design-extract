// Metric overrides that make one font occupy the same space as another, so a
// swap (or the moment before a web font loads) does not move the layout.
//
// For a face F that should behave like target T:
//
//   size-adjust       = (T.width / T.em) / (F.width / F.em)
//   ascent-override   = (T.ascent / T.em) / size-adjust
//   descent-override  = (T.descent / T.em) / size-adjust
//   line-gap-override = (T.lineGap / T.em) / size-adjust
//
// size-adjust scales F's glyphs so its average Latin character is as wide as T's
// (so lines break in the same places). CSS multiplies the three overrides by
// size-adjust, which is why they are divided by it here: the final ascent,
// descent and line gap come out equal to T's. `width` is the average Latin
// advance, weighted by English letter frequency.

// Metrics of the system fonts used as loading fallbacks (from @capsizecss/metrics).
export const SYSTEM_FALLBACKS = {
  sans: { name: 'Arial', stack: 'Arial, sans-serif', em: 2048, ascent: 1854, descent: 434, lineGap: 67, width: 913 },
  serif: { name: 'Times New Roman', stack: '"Times New Roman", serif', em: 2048, ascent: 1825, descent: 443, lineGap: 87, width: 832 },
  mono: { name: 'Courier New', stack: '"Courier New", monospace', em: 2048, ascent: 1705, descent: 615, lineGap: 0, width: 1229 },
};

const round2 = (n) => Math.round(n * 100) / 100;

/** Metrics of a font file: the line metrics a browser would use, and the width. */
export function metricsFromFile(m) {
  if (!m?.unitsPerEm || !m.widthAvg) return null;
  let ascent = m.ascender;
  let descent = Math.abs(m.descender ?? 0);
  let lineGap = m.lineGap ?? 0;
  if (m.useTypoMetrics && m.typoAscender != null) {
    ascent = m.typoAscender; descent = Math.abs(m.typoDescender); lineGap = m.typoLineGap ?? 0;
  }
  if (!ascent) { ascent = m.winAscent; descent = m.winDescent; lineGap = 0; }
  if (!ascent) return null;
  return { em: m.unitsPerEm, ascent, descent, lineGap, width: m.widthAvg };
}

export function metricsFromCatalogue(entry) {
  return { em: entry.u, ascent: entry.a, descent: entry.d, lineGap: entry.g, width: entry.w };
}

/** The four descriptor values (percent) that make `face` match `target`. */
export function fitOverrides(target, face) {
  const sizeAdjust = (target.width / target.em) / (face.width / face.em);
  const over = (v) => (v / target.em) / sizeAdjust;
  return {
    sizeAdjust: round2(sizeAdjust * 100),
    ascentOverride: round2(over(target.ascent) * 100),
    descentOverride: round2(over(target.descent) * 100),
    lineGapOverride: round2(over(target.lineGap) * 100),
  };
}

// Names come from a stranger's stylesheet: keep only characters that cannot end a
// comment or a string, so they are safe in the CSS written below.
const safe = (name) => String(name).replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 80) || 'Original';
const q = (name) => `"${String(name).replace(/["\\]/g, '')}"`;
const pct = (n) => `${n}%`;

function descriptors(o) {
  return [
    `  size-adjust: ${pct(o.sizeAdjust)};`,
    `  ascent-override: ${pct(o.ascentOverride)};`,
    `  descent-override: ${pct(o.descentOverride)};`,
    `  line-gap-override: ${pct(o.lineGapOverride)};`,
  ].join('\n');
}

/**
 * CSS that swaps `original` for the catalogue family `alt` without layout shift.
 * Two faces: the alternative adjusted to the original's metrics, and a system
 * fallback adjusted the same way for the moment before the alternative loads.
 * The alternative's file is not bundled: point `src` at your own copy.
 */
export function swapCss({ original: rawOriginal, originalMetrics, alt }) {
  const original = safe(rawOriginal);
  const target = originalMetrics;
  const altMetrics = metricsFromCatalogue(alt);
  const fit = fitOverrides(target, altMetrics);
  const cls = alt.c === 'display' ? alt.s || 'sans' : alt.c;
  const system = SYSTEM_FALLBACKS[cls === 'mono' ? 'mono' : cls === 'serif' || cls === 'slab' ? 'serif' : 'sans'];
  const fallback = fitOverrides(target, system);
  const [lo, hi] = alt.wt;
  const file = `${alt.n.replace(/\s+/g, '')}.woff2`;
  const generic = cls === 'mono' ? 'monospace' : cls === 'serif' || cls === 'slab' ? 'serif' : 'sans-serif';
  const fitName = `${alt.n} Fit`;
  const fallbackName = `${alt.n} Fallback`;
  return [
    `/* Replace ${original} with ${alt.n} (${cls}) so text keeps the same width and line height. */`,
    `/* ${alt.n} is open source. Download it from Google Fonts and self-host the file. */`,
    '@font-face {',
    `  font-family: ${q(fitName)};`,
    `  src: local(${q(alt.n)}), url("/fonts/${file}") format("woff2");`,
    `  font-weight: ${lo === hi ? lo : `${lo} ${hi}`};`,
    '  font-style: normal;',
    '  font-display: swap;',
    descriptors(fit),
    '}',
    '',
    '/* Shown while the file loads, sized like the original. */',
    '@font-face {',
    `  font-family: ${q(fallbackName)};`,
    `  src: local(${q(system.name)});`,
    descriptors(fallback),
    '}',
    '',
    ':root {',
    `  --font-${original.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}: ${q(fitName)}, ${q(fallbackName)}, ${generic};`,
    '}',
  ].join('\n');
}
