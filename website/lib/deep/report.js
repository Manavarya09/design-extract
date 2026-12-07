// Assemble the Deep Crawl report, the Vault "deep" snapshot and the markdown
// cleanup plan from page profiles. Pure.

import { buildInventory } from './cluster.js';
import { mergeTokens, findInconsistencies } from './merge.js';
import { KINDS } from './profile.js';
import { parseHex } from '../../../src/snapshot/color.js';

export const REPORT_VERSION = 1;
const MAX_CLUSTERS_PER_KIND = 25;
const r3 = (n) => Math.round(n * 1000) / 1000;

/**
 * @param profiles  page profiles (profilePage output)
 * @param meta      { url, templates, crawl: { discovered, probed, sampled, ok, failed, skipped, robots, stopped, bytes, ms }, shots: { [url]: index } }
 */
export function buildReport(profiles, meta = {}) {
  const tokens = mergeTokens(profiles);
  const inconsistencies = findInconsistencies(profiles, tokens);
  const inventory = buildInventory(profiles);
  const shots = meta.shots || {};

  const kinds = {};
  for (const kind of KINDS) {
    const inv = inventory[kind];
    kinds[kind] = {
      total: inv.total, uses: inv.uses, core: inv.core, oneOffs: inv.oneOffs, coverage: inv.coverage, sentence: inv.sentence,
      clusters: inv.clusters.slice(0, MAX_CLUSTERS_PER_KIND).map((c) => {
        const shotUrl = c.pageUrls.find((u) => shots[u] != null);
        return { ...c, shot: shotUrl ? shots[shotUrl] : null, shotUrl: shotUrl || null };
      }),
    };
  }

  const consistency = Math.max(0, 100 - Math.round(
    inconsistencies.pages.reduce((s, p) => s + p.score, 0) / Math.max(1, inconsistencies.pages.length)));

  return {
    v: REPORT_VERSION,
    url: meta.url || null,
    generatedAt: meta.generatedAt || null,
    crawl: meta.crawl || {},
    templates: (meta.templates || []).slice(0, 80),
    pages: profiles.length,
    consistency,
    tokens,
    inventory: kinds,
    inconsistencies: {
      totals: inconsistencies.totals,
      worst: inconsistencies.worst,
      offenders: inconsistencies.offenders,
      // The heatmap: one row per page, one share (0..1) per dimension.
      pages: inconsistencies.pages.map((p) => ({
        url: p.url, score: p.score,
        colors: p.colors.share, spacing: p.spacing.share, type: p.type.share,
        examples: {
          colors: p.colors.examples.slice(0, 3), spacing: p.spacing.examples.slice(0, 3), type: p.type.examples.slice(0, 3),
        },
      })),
    },
    shots: Object.keys(shots).length,
  };
}

// ---- the Vault snapshot ---------------------------------------------------

function lightness(hex) {
  const c = parseHex(hex);
  return c ? (0.299 * c.r + 0.587 * c.g + 0.114 * c.b) / 255 : 0.5;
}
function chroma(hex) {
  const c = parseHex(hex);
  return c ? (Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b)) / 255 : 0;
}

/** Snapshot-shaped data (schema v1 fields the Vault pages read) for the merged site. */
export function deepSnapshot(report, { engine = 'designlang-deep', capturedAt = null, fonts = [] } = {}) {
  const t = report.tokens;
  const colors = t.colors.map((c) => ({ hex: c.hex, share: c.share, count: c.uses }));
  const chromatic = t.colors.filter((c) => chroma(c.hex) > 0.2);
  const lights = t.colors.filter((c) => lightness(c.hex) > 0.9).sort((a, b) => b.uses - a.uses);
  const darks = t.colors.filter((c) => lightness(c.hex) < 0.3).sort((a, b) => b.uses - a.uses);
  const tokenMap = {};
  t.colors.slice(0, 24).forEach((c, i) => { tokenMap[`color.${i + 1}`] = { type: 'color', value: c.hex, confidence: c.confidence }; });
  t.sizes.forEach((s) => { tokenMap[`fontSize.${s.value}`] = { type: 'dimension', value: `${s.value}px`, confidence: s.confidence }; });
  t.spacing.scale.forEach((s) => { tokenMap[`space.${s.value}`] = { type: 'dimension', value: `${s.value}px`, confidence: s.confidence }; });
  t.radii.forEach((s) => { tokenMap[`radius.${s.value}`] = { type: 'dimension', value: `${s.value}px`, confidence: s.confidence }; });
  const fontShare = fonts.reduce((s, f) => s + f.count, 0) || 1;
  const data = {
    v: 1,
    kind: 'deep',
    url: report.url,
    finalUrl: report.url,
    capturedAt,
    engine,
    viewport: { w: 1280, h: 800 },
    roles: {
      primary: chromatic[0]?.hex || null,
      secondary: chromatic[1]?.hex || null,
      accent: chromatic[2]?.hex || null,
      text: darks[0]?.hex || null,
      background: lights[0]?.hex || null,
      surface: lights[1]?.hex || null,
      fontHeading: fonts[0]?.family || null,
      fontBody: fonts[0]?.family || null,
    },
    colors,
    fonts: fonts.map((f) => ({ family: f.family, share: r3(f.count / fontShare) })),
    sizes: t.sizes.map((s) => s.value),
    spacing: { base: t.spacing.base, scale: t.spacing.scale.map((s) => s.value) },
    radii: t.radii.map((s) => s.value),
    shadows: [],
    motion: { durations: [], easings: [] },
    components: Object.fromEntries(KINDS.map((k) => [k, report.inventory[k].uses]).filter(([, n]) => n > 0)),
    componentStyles: {},
    scores: { overall: report.consistency, a11y: null },
    tokens: tokenMap,
    deep: {
      pages: report.pages, confidence: t.confidence, consistency: report.consistency,
      styles: Object.fromEntries(KINDS.map((k) => [k, { total: report.inventory[k].total, core: report.inventory[k].core }])),
    },
  };
  return data;
}

// ---- cleanup plan -----------------------------------------------------------

const path = (u) => { try { const x = new URL(u); return x.pathname + x.search || '/'; } catch { return u; } };
const pct = (n) => `${Math.round(n * 100)}%`;
const cell = (s) => String(s).replace(/\|/g, '\\|');

function styleLine(s) {
  const bits = [];
  if (s.bg) bits.push(`bg ${s.bg}`);
  if (s.color) bits.push(`text ${s.color}`);
  bits.push(`radius ${s.radius}px`, `padding ${s.pad.join(' ')}`, `${s.fontSize}px/${s.fontWeight}`);
  if (s.border) bits.push(`border ${s.border.w}px ${s.border.color || ''}`.trim());
  if (s.shadow) bits.push('shadow');
  return bits.join(', ');
}

/** The "export cleanup plan" markdown. */
export function cleanupPlanMarkdown(report, { host = '' } = {}) {
  const t = report.tokens;
  const inc = report.inconsistencies;
  const L = [];
  L.push(`# Design cleanup plan${host ? `: ${host}` : ''}`, '');
  L.push(`Deep Crawl of ${report.pages} pages (${(report.templates || []).length} templates). Consistency score ${report.consistency}/100, token confidence ${Math.round(t.confidence * 100)}%.`, '');

  L.push('## 1. Fix the worst pages first', '');
  if (inc.worst.length) {
    L.push('| Page | Off-system share |', '|---|---|');
    for (const w of inc.worst.slice(0, 10)) L.push(`| ${cell(path(w.url))} | ${w.score}% |`);
  } else L.push('No pages are out of line.');
  L.push('');

  L.push('## 2. Colours', '');
  L.push(`Keep these ${t.colors.length} colours as the palette: ${t.colors.slice(0, 12).map((c) => `\`${c.hex}\` (${Math.round(c.confidence * 100)}%)`).join(', ')}.`, '');
  if (inc.offenders.colors.length) {
    L.push('Replace these off-token colours:', '', '| Colour | Replace with | Uses | Pages |', '|---|---|---|---|');
    for (const o of inc.offenders.colors.slice(0, 15)) L.push(`| \`${o.value}\` | \`${o.nearest}\` | ${o.uses} | ${o.pages} |`);
  } else L.push('No off-token colours found.');
  L.push('');

  L.push('## 3. Spacing', '');
  L.push(`Base unit ${t.spacing.base}px. Scale: ${t.spacing.scale.map((s) => `${s.value}`).join(', ') || 'none'}.`, '');
  if (inc.offenders.spacing.length) {
    L.push('| Off-scale value | Snap to | Uses | Pages |', '|---|---|---|---|');
    for (const o of inc.offenders.spacing.slice(0, 15)) L.push(`| ${o.value}px | ${o.nearest}px | ${o.uses} | ${o.pages} |`);
  } else L.push('All spacing sits on the scale.');
  L.push('');

  L.push('## 4. Type sizes', '');
  L.push(`Scale: ${t.sizes.map((s) => `${s.value}px`).join(', ') || 'none'}.`, '');
  if (inc.offenders.type.length) {
    L.push('| Off-scale size | Use | Uses | Pages |', '|---|---|---|---|');
    for (const o of inc.offenders.type.slice(0, 15)) L.push(`| ${o.value}px | ${o.nearest}px | ${o.uses} | ${o.pages} |`);
  } else L.push('All type sizes sit on the scale.');
  L.push('');

  L.push('## 5. Components', '');
  for (const kind of KINDS) {
    const inv = report.inventory[kind];
    L.push(`### ${kind[0].toUpperCase()}${kind.slice(1)}s`, '', `${inv.sentence}.`, '');
    const core = inv.clusters.filter((c) => c.role === 'core');
    const odd = inv.clusters.filter((c) => c.role === 'one-off');
    for (const c of core) L.push(`- Keep: ${styleLine(c.style)} (${pct(c.share)} of uses, ${c.pages} pages)`);
    for (const c of odd.slice(0, 8)) L.push(`- Merge into the closest kept style: ${styleLine(c.style)} (${c.count} uses${c.pageUrls[0] ? `, e.g. ${path(c.pageUrls[0])}` : ''})`);
    if (odd.length > 8) L.push(`- ...and ${odd.length - 8} more one-offs`);
    L.push('');
  }

  L.push('## 6. Tokens to adopt', '', '| Token | Value | Confidence |', '|---|---|---|');
  const rows = [
    ...t.colors.slice(0, 8).map((c) => ['color', c.hex, c.confidence]),
    ...t.sizes.map((s) => ['font size', `${s.value}px`, s.confidence]),
    ...t.spacing.scale.map((s) => ['space', `${s.value}px`, s.confidence]),
    ...t.radii.map((s) => ['radius', `${s.value}px`, s.confidence]),
  ];
  for (const [name, value, conf] of rows) L.push(`| ${name} | \`${value}\` | ${Math.round(conf * 100)}% |`);
  L.push('');
  return L.join('\n');
}
