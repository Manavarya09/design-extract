// Assemble a Font intelligence report from identified fonts.
//
//   buildReport({ url, identified, typography, tier, now }) -> report
//
// tier 'pro' adds licence checks, free alternatives (with copy-ready CSS) and
// specimen data. tier 'free' keeps identification and type-pairing roles only.
// The report holds names, numbers and CSS. It never holds font bytes or a
// copy of any font's licence file beyond the text the font itself states.

import { classifyLicence, LICENCE_KINDS, VERIFY_NOTE } from './licence.js';
import { findFamily, googleCssUrl, googleFontsUrl, CATALOGUE_AS_OF } from './catalogue.js';
import { describeTarget, rankAlternatives, usualSubstitutes } from './similarity.js';
import { metricsFromCatalogue, metricsFromFile, fitOverrides, swapCss } from './adjust.js';
import { typeRoles } from './roles.js';

export const REPORT_VERSION = 1;
export const PRO_ONLY = ['licence checks', 'free alternatives', 'specimens', 'saved reports'];

function hostOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; }
}

function fileSummary(f) {
  return {
    host: f.host, file: f.file, format: f.format, bytes: f.bytes ?? null, analysed: !!f.analysed,
    ...(f.reason && { reason: f.reason }), ...(f.weightHint && { weight: f.weightHint }),
  };
}

// The name a designer knows the family by: the font file's own name when it
// has a readable one ("Söhne VF" for the CSS family "sohne-var"), without the
// packaging suffixes ("Variable", "VF", "Web").
export function displayNameOf(entry) {
  const own = entry.nameTable?.family;
  const name = own && /[a-z]{2}/i.test(own) ? own : entry.family;
  return String(name)
    .replace(/[\s_-]+(arab|cyrl|grek|hebr|deva|thai|jpan|kore|latn)$/i, '')
    .replace(/[\s_-]+(variable|vf|var|web|webfont)$/i, '').trim() || entry.family;
}

const GENERIC_CLASS = { 'sans-serif': 'sans', serif: 'serif', monospace: 'mono' };
const loose = (s) => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '');

// The CSS generic the page's stacks fall back to for this family, as a class hint.
function classHintFor(entry, typography) {
  const fams = typography?.families || [];
  const hit = fams.find((f) => loose(f.name) === loose(entry.family)) || fams.find((f) => loose(f.name) === loose(entry.nameTable?.family));
  if (hit?.generic) return GENERIC_CLASS[hit.generic] || null;
  if (hit?.usage === 'mono') return 'mono';
  return null;
}

function basicEntry(entry) {
  return {
    family: entry.family,
    displayName: displayNameOf(entry),
    ...(entry.cssFamilies?.length > 1 && { cssFamilies: entry.cssFamilies }),
    ...(entry.subsets?.length && { subsets: entry.subsets }),
    source: entry.source,
    weights: entry.weights,
    styles: entry.styles,
    provider: entry.provider,
    hosting: entry.kind,
    variable: !!entry.variable,
    axes: entry.axes || [],
    nameTable: entry.nameTable || null,
    files: (entry.files || []).map(fileSummary),
  };
}

function proEntry(entry, typography) {
  const base = basicEntry(entry);
  const licence = classifyLicence(entry);
  const own = findFamily(entry.nameTable?.family || entry.family);
  // A file without the Latin alphabet (a script subset) has no Latin metrics to compare.
  const latinMetrics = entry.latin === false ? null : entry.metrics;
  const target = describeTarget({
    family: entry.family,
    metrics: latinMetrics,
    catalogueEntry: licence.kind === 'open' ? own : null,
    weights: entry.weights,
    italic: (entry.styles || []).some((s) => /italic|oblique/i.test(s)),
    classHint: classHintFor(entry, typography),
  });
  const originalMetrics = metricsFromFile(latinMetrics) || (own ? metricsFromCatalogue(own) : null);

  let alternatives = [];
  let alternativesNote = null;
  if (licence.kind === 'open') alternativesNote = 'Already free to use, so no alternatives are needed.';
  else if (own) alternativesNote = `${own.n} is itself on Google Fonts: load it from there or self-host the Google release, and no alternative is needed.`;
  else if (!originalMetrics || target.x == null) {
    alternativesNote = entry.latin === false
      ? 'Only a non-Latin subset of this font was read, so there are no Latin metrics to compare with.'
      : 'The font file could not be read, so there are no metrics to compare with.';
  } else {
    const prefer = usualSubstitutes(entry.nameTable?.family, entry.family, base.displayName) || [];
    alternatives = rankAlternatives({ ...target, family: base.displayName }, { limit: 3, prefer, exclude: [entry.family] }).map((a) => ({
      family: a.family,
      score: a.score,
      class: a.class,
      reasons: a.reasons,
      weights: a.entry.wt,
      url: googleFontsUrl(a.family),
      cssUrl: googleCssUrl(a.entry),
      overrides: fitOverrides(originalMetrics, metricsFromCatalogue(a.entry)),
      css: swapCss({ original: entry.family, originalMetrics, alt: a.entry }),
      ...(a.usual && { usual: true }),
    }));
  }

  const specimen = {
    // The original is only shown where it is open source and hosted by Google Fonts;
    // anything else is shown from the viewer's own installed copy, never from our servers.
    original: licence.kind === 'open' && own
      ? { family: entry.family, cssUrl: googleCssUrl(own), source: 'google-fonts' }
      : { family: entry.family, cssUrl: null, source: 'installed' },
    class: target.cls,
  };

  return {
    ...base,
    licence,
    alternatives,
    alternativesNote,
    specimen,
    metrics: originalMetrics ? {
      xHeight: target.x != null ? round3(target.x) : null,
      capHeight: target.h != null ? round3(target.h) : null,
      width: target.w != null ? round3(target.w) : null,
      class: target.cls,
    } : null,
  };
}

const round3 = (n) => Math.round(n * 1000) / 1000;

export function buildReport({ url, identified, typography, tier = 'free', now = new Date() }) {
  const pro = tier === 'pro';
  const entries = identified?.fonts || [];
  const fonts = entries.map((e) => (pro ? proEntry(e, typography) : basicEntry(e)));

  const fontFor = (family) => fonts.find((f) => f.family === family || f.cssFamilies?.includes(family))
    || fonts.find((f) => loose(f.family) === loose(family) || loose(f.displayName) === loose(family));
  const classOf = (family) => {
    const mine = fontFor(family);
    const cls = mine?.metrics?.class;
    if (cls) return cls;
    const hit = findFamily(mine?.displayName || family);
    return hit ? (hit.c === 'display' ? hit.s || 'display' : hit.c) : 'unknown';
  };
  const roles = typeRoles(typography?.families || [], { classOf });
  // Roles name CSS families ("sohne-var"); add the name the file gives ("Söhne").
  for (const key of ['heading', 'body', 'ui', 'mono']) {
    const r = roles[key];
    const f = r && fontFor(r.family);
    if (f && f.displayName && f.displayName !== r.family) r.displayName = f.displayName;
  }
  // A code face the page loads but this page never set text in is still its mono role.
  if (!roles.mono) {
    const mono = fonts.find((f) => f.metrics?.class === 'mono' || /mono|code/i.test(`${f.family} ${f.displayName}`));
    if (mono) roles.mono = { family: mono.family, count: 0, loadedOnly: true, ...(mono.displayName !== mono.family && { displayName: mono.displayName }) };
  }

  const summary = { families: fonts.length };
  if (pro) {
    for (const k of LICENCE_KINDS) summary[k] = fonts.filter((f) => f.licence.kind === k).length;
    summary.needAttention = fonts.filter((f) => f.licence.kind !== 'open').length;
  }

  return {
    version: REPORT_VERSION,
    url,
    host: hostOf(url),
    generatedAt: now.toISOString(),
    tier,
    catalogueAsOf: CATALOGUE_AS_OF,
    verify: VERIFY_NOTE,
    summary,
    fonts,
    roles,
    ...(identified?.iconFonts?.length && { iconFonts: identified.iconFonts }),
    ...(identified?.fallbacks?.length && { fallbacks: identified.fallbacks }),
    ...(!pro && { locked: PRO_ONLY }),
  };
}
