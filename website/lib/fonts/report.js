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
import { describeTarget, rankAlternatives } from './similarity.js';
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

function basicEntry(entry) {
  return {
    family: entry.family,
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

function proEntry(entry) {
  const base = basicEntry(entry);
  const licence = classifyLicence(entry);
  const own = findFamily(entry.nameTable?.family || entry.family);
  const target = describeTarget({
    family: entry.family,
    metrics: entry.metrics,
    catalogueEntry: licence.kind === 'open' ? own : null,
    weights: entry.weights,
    italic: (entry.styles || []).some((s) => /italic|oblique/i.test(s)),
  });
  const originalMetrics = metricsFromFile(entry.metrics) || (own ? metricsFromCatalogue(own) : null);

  let alternatives = [];
  let alternativesNote = null;
  if (licence.kind === 'open') alternativesNote = 'Already free to use, so no alternatives are needed.';
  else if (!originalMetrics || target.x == null) alternativesNote = 'The font file could not be read, so there are no metrics to compare with.';
  else {
    alternatives = rankAlternatives(target, { limit: 3 }).map((a) => ({
      family: a.family,
      score: a.score,
      class: a.class,
      reasons: a.reasons,
      weights: a.entry.wt,
      url: googleFontsUrl(a.family),
      cssUrl: googleCssUrl(a.entry),
      overrides: fitOverrides(originalMetrics, metricsFromCatalogue(a.entry)),
      css: swapCss({ original: entry.family, originalMetrics, alt: a.entry }),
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
  const fonts = entries.map((e) => (pro ? proEntry(e) : basicEntry(e)));

  const classOf = (family) => {
    const mine = fonts.find((f) => f.family === family);
    const cls = mine?.metrics?.class;
    if (cls) return cls;
    const hit = findFamily(family);
    return hit ? (hit.c === 'display' ? hit.s || 'display' : hit.c) : 'unknown';
  };
  const roles = typeRoles(typography?.families || [], { classOf });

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
    ...(!pro && { locked: PRO_ONLY }),
  };
}
