// One reading for the awards: the brand that lib/brands/parse.js already
// builds from a design-language file, plus the few extra measurements the
// awards score needs from the same file. Pure: no file system, no network.

import { parseBrand, section, tableRows } from '../brands/parse.js';
import { toHex } from '../../../src/slop/color.js';

const COLOR = /rgba?\([^)]*\)|#[0-9a-fA-F]{3,8}\b/g;

function gradientsOf(md) {
  const blocks = [section(md, 'Gradients'), section(section(md, 'Color Palette'), 'Gradients', 3)].join('\n');
  const seen = new Set();
  const out = [];
  for (const line of blocks.split('\n')) {
    const m = line.match(/((?:repeating-)?(?:linear|radial|conic)-gradient\(.+\))\s*(?:,\s*none)?;?\s*$/);
    if (!m || seen.has(m[1])) continue;
    seen.add(m[1]);
    // Distinct colours only: one colour fading to its own transparent form is
    // a single stop, as the indigo-gradient check intends.
    const stops = [...new Set((m[1].match(COLOR) || []).map((c) => toHex(c)).filter(Boolean))];
    out.push({ raw: m[1], stops: stops.map((color) => ({ color })) });
  }
  return out;
}

function headingsOf(md) {
  const out = new Set();
  for (const m of section(section(md, 'Brand Voice'), 'Sample Headings', 3).matchAll(/^> (.+)$/gm)) out.add(m[1].trim());
  return [...out].filter((h) => h.length > 1);
}

function sectionsOf(md) {
  return tableRows(section(md, 'Section Roles'))
    .map(([index, role, heading]) => ({ index: Number(index), role, heading: heading && heading !== '—' ? heading : null }))
    .filter((s) => Number.isInteger(s.index) && s.role);
}

export function readingFrom(slug, md, tokens = null) {
  const brand = parseBrand(slug, md, tokens);
  const a11ySec = section(md, 'Accessibility (WCAG 2.1)');
  const pairs = a11ySec.match(/(\d+) passing, (\d+) failing color pairs/);
  const motionSec = section(md, 'Motion Language');
  const intentSec = section(md, 'Page Intent');
  const failingDetail = tableRows(section(a11ySec, 'Failing Color Pairs', 3))
    .map(([fg, bg, ratio, , usedOn]) => ({ fg, bg, ratio, usedOn: usedOn || null }))
    .filter((p) => p.fg?.startsWith('#'));
  return {
    ...brand,
    measured: {
      // Colour pairs the contrast audit tested. Zero pairs means the audit
      // had nothing to test, whatever percentage it printed.
      pairs: pairs ? { passing: Number(pairs[1]), failing: Number(pairs[2]) } : { passing: brand.a11y.passing.length, failing: brand.a11y.failing.length },
      failingDetail,
      // Distinct colours painted on the page (the full inventory, not only the named roles).
      colourCount: tableRows(section(section(md, 'Color Palette'), 'Full Color Inventory', 3)).filter(([hex]) => /^#[0-9a-f]{3,8}$/i.test(hex || '')).length || null,
      gradients: gradientsOf(md),
      headings: headingsOf(md),
      sections: sectionsOf(md),
      pageType: (intentSec.match(/\*\*Type:\*\* `([^`]+)`/) || [])[1] || null,
      scrollLinked: /\*\*Scroll-linked:\*\* yes/.test(motionSec),
      strengths: ((section(md, 'Design System Score').match(/\*\*Strengths:\*\* (.+)$/m) || [])[1] || '').split(',').map((s) => s.trim()).filter(Boolean),
    },
  };
}

// The reading in the shape the extractor's own genericness checks read
// (src/slop/detectors.js), holding only what the reading file records.
export function slopDesign(reading) {
  const role = (name) => reading.colors.roles.find((r) => r.role === name)?.hex || null;
  return {
    meta: { url: `https://${reading.host}` },
    colors: { primary: role('Primary'), secondary: role('Secondary'), accent: role('Accent') },
    typography: { families: reading.fonts.map((f) => ({ name: f.family, usage: f.kind === 'mono' ? 'mono' : f.use })) },
    borders: { radii: reading.radii.map((r) => ({ value: r.value, count: r.count || 1 })) },
    gradients: { gradients: reading.measured.gradients },
    voice: { sampleHeadings: reading.measured.headings },
    sectionRoles: { sections: reading.measured.sections },
  };
}
