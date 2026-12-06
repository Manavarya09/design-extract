// The awards score: one overall number and six craft scores from one reading.
//
// Where the extractor already scores something, that number is used as it is:
// the Design System Score categories, the WCAG contrast audit and the Slop
// Score checks. Only motion has no extractor score, so it is worked out here
// from the motion measurements, and the method page says so.
//
// Every score carries the measurements it came from. A reading of a bot-check
// page, or one too thin to describe, is refused and never gets a number.
// Pure: no file system, no network, no clock.

import { scoreGeneric } from '../../../src/slop/score.js';
import { DETECTORS } from '../../../src/slop/detectors.js';
import { slopDesign } from './reading.js';

// Changes to weights, formulas or refusals bump this. Scores made under
// different versions are never compared (see mostImproved in rank.js).
export const METHOD_VERSION = '1.0';

export const CRAFTS = [
  { id: 'type', label: 'Type', award: 'Best type', weight: 20 },
  { id: 'colour', label: 'Colour system', award: 'Best colour system', weight: 20 },
  { id: 'system', label: 'Spacing and consistency', award: 'Most consistent system', weight: 20 },
  { id: 'accessibility', label: 'Accessibility', award: 'Most accessible', weight: 20 },
  { id: 'motion', label: 'Motion', award: 'Best motion', weight: 10 },
  { id: 'originality', label: 'Least generic', award: 'Least generic', weight: 10 },
];
export const CRAFT_IDS = CRAFTS.map((c) => c.id);
export const craftById = (id) => CRAFTS.find((c) => c.id === id) || null;

// The Slop Score checks a stored reading file can answer. The other checks
// read page-level facts in the browser, which a stored reading does not hold.
export const GENERIC_CHECKS = ['indigo-gradient', 'default-face-only', 'emoji-icons', 'uniform-radius', 'stock-copy', 'default-palette'];
const GENERIC_DETECTORS = DETECTORS.filter((d) => GENERIC_CHECKS.includes(d.id));

// Durations longer than this are loops and ambient animation, not interface motion.
export const UI_DURATION_MAX_MS = 5000;
const GOOD_EASING = ['custom', 'ease-out', 'spring'];
const PLAIN_EASING = ['ease-in-out', 'ease-in'];

const round1 = (n) => Math.round(n * 10) / 10;
const cat = (reading, name) => reading.score?.categories.find((c) => c.name === name)?.score ?? null;
const ev = (label, value, where) => ({ label, value: String(value), where });

export function refusal(reading) {
  if (reading.blocked) {
    return { reason: 'blocked', detail: `The page that loaded was a bot check ("${reading.siteTitle || 'no title'}"), not the site.` };
  }
  if (!reading.valid) {
    const missing = [];
    if (!reading.fonts.length) missing.push('no font families');
    if (reading.typeScale.length < 4) missing.push(`${reading.typeScale.length} font sizes (4 needed)`);
    if (reading.colors.roles.length + reading.colors.neutrals.length < 3) missing.push('fewer than 3 colours');
    return { reason: 'thin', detail: `The reading is too thin to score: ${missing.join(', ') || 'too little was measured'}.` };
  }
  if (!reading.score || ['Typography Consistency', 'Color Discipline', 'Spacing System'].some((n) => cat(reading, n) === null)) {
    return { reason: 'no-score', detail: 'The reading has no Design System Score to build on.' };
  }
  // Accessibility is a fifth of the score. A reading whose contrast audit
  // tested nothing is incomplete, and is not ranked on the other four fifths.
  const { passing, failing } = reading.measured.pairs;
  if (passing + failing === 0 || reading.a11y.score === null) {
    return { reason: 'incomplete', detail: 'The contrast audit found no text and background pairs to test, so accessibility could not be measured. A new reading can fix this.' };
  }
  return null;
}

function typeCraft(r) {
  return {
    score: cat(r, 'Typography Consistency'),
    source: 'Design System Score: Typography Consistency',
    evidence: [
      ev('Font families', `${r.fonts.length}: ${r.fonts.map((f) => f.family).join(', ')}`, 'Typography, Font Families'),
      ev('Font sizes', r.typeScale.length, 'Typography, Type Scale'),
      ev('Font weights', r.weights.length ? `${r.weights.length}: ${r.weights.map((w) => w.weight).join(', ')}` : 'not recorded', 'Typography, Font Weights in Use'),
    ],
  };
}

function colourCraft(r) {
  return {
    score: cat(r, 'Color Discipline'),
    source: 'Design System Score: Color Discipline',
    evidence: [
      ev('Primary colour', r.colors.primary || 'none found', 'Color Palette, Primary Colors'),
      ev('Role colours', r.colors.roles.map((c) => `${c.role} ${c.hex}`).join(', ') || 'none', 'Color Palette, Primary Colors'),
      ev('Neutrals', r.colors.neutrals.length, 'Color Palette, Neutral Colors'),
    ],
  };
}

const SYSTEM_PARTS = ['Spacing System', 'Border Radius Consistency', 'Shadow Consistency', 'CSS Tokenization'];
function systemCraft(r) {
  const parts = SYSTEM_PARTS.map((name) => [name, cat(r, name)]).filter(([, v]) => v !== null);
  return {
    score: parts.length ? round1(parts.reduce((n, [, v]) => n + v, 0) / parts.length) : null,
    source: `Mean of Design System Score: ${parts.map(([n]) => n).join(', ')}`,
    evidence: [
      ...parts.map(([name, v]) => ev(name, `${v}/100`, 'Design System Score')),
      ev('Spacing values', r.spacing.length, 'Spacing'),
      ev('Corner radii', r.radii.length, 'Border Radii'),
      ev('Shadows', r.shadowCount, 'Box Shadows'),
    ],
  };
}

function accessibilityCraft(r) {
  const { passing, failing } = r.measured.pairs;
  const tested = passing + failing;
  // An audit that tested no colour pairs prints 100%; that is no measurement.
  if (!tested || r.a11y.score === null) {
    return { score: null, source: 'WCAG 2.1 contrast audit', note: 'The contrast audit found no text and background pairs to test.', evidence: [ev('Colour pairs tested', 0, 'Accessibility (WCAG 2.1)')] };
  }
  return {
    score: r.a11y.score,
    source: 'WCAG 2.1 contrast audit',
    // How much the score rests on: the tie-break for this craft (rank.js).
    depth: tested,
    evidence: [
      ev('Colour pairs tested', `${tested}: ${passing} pass, ${failing} fail`, 'Accessibility (WCAG 2.1)'),
      ...r.measured.failingDetail.slice(0, 3).map((p) => ev('Failing pair', `${p.fg} on ${p.bg}, ${p.ratio}${p.usedOn ? `, ${p.usedOn}` : ''}`, 'Accessibility, Failing Color Pairs')),
    ],
  };
}

// The one craft the extractor does not score. Three parts, 100 in all:
//   duration scale  40: 3 or more interface durations 40, two 28, one 15
//   easing choice   30: most-used curve is custom, ease-out or spring 30;
//                       ease-in-out or ease-in 20; linear or steps 10
//   easing focus    30: the share of all easing uses that the most-used
//                       family carries, times 30 (80% of uses is 24)
export function motionCraft(r) {
  const durations = r.motion.durations.filter((d) => d.ms > 0 && d.ms <= UI_DURATION_MAX_MS);
  const easings = r.motion.easings.filter((e) => e.uses > 0);
  if (!durations.length && !easings.length) {
    return { score: null, source: 'Awards method: motion', note: 'No transitions or animations were measured on the page.', evidence: [] };
  }
  const scale = durations.length >= 3 ? 40 : durations.length === 2 ? 28 : durations.length === 1 ? 15 : 0;
  const uses = easings.reduce((n, e) => n + e.uses, 0);
  const top = [...easings].sort((a, b) => b.uses - a.uses)[0] || null;
  const choice = !top ? 0 : GOOD_EASING.includes(top.family) ? 30 : PLAIN_EASING.includes(top.family) ? 20 : 10;
  const share = top ? top.uses / uses : 0;
  const focus = Math.round(share * 30);
  return {
    score: scale + choice + focus,
    source: 'Awards method: motion (duration scale 40, easing choice 30, easing focus 30)',
    parts: { scale, choice, focus },
    evidence: [
      ev('Interface durations', durations.length ? `${durations.length}: ${durations.map((d) => `${d.ms}ms`).join(', ')}` : 'none', 'Motion Language, Duration Tokens'),
      ev('Most-used easing', top ? `${top.family}, ${top.uses} of ${uses} uses (${Math.round(share * 100)}%)` : 'none', 'Motion Language, Easing Families'),
      ...(r.motion.feel ? [ev('Feel', r.motion.feel, 'Motion Language')] : []),
    ],
  };
}

function originalityCraft(r) {
  const generic = scoreGeneric(slopDesign(r), GENERIC_DETECTORS);
  return {
    score: 100 - generic.score,
    source: `100 minus the Slop Score, on the ${GENERIC_DETECTORS.length} checks a stored reading can answer`,
    slop: { score: generic.score, band: generic.band, checks: GENERIC_DETECTORS.length, flags: generic.flags.map((f) => ({ id: f.id, label: f.label, why: f.why, evidence: f.evidence })) },
    evidence: [
      ev('Slop Score', `${generic.score} (${generic.band})`, 'Slop Score'),
      ...(generic.flags.length
        ? generic.flags.flatMap((f) => f.evidence.slice(0, 2).map((e) => ev(f.label, `${e.where}: ${e.value}`, 'Slop Score')))
        : [ev('Generic tells found', `0 of ${GENERIC_DETECTORS.length} checks`, 'Slop Score')]),
    ],
  };
}

const BUILD = { type: typeCraft, colour: colourCraft, system: systemCraft, accessibility: accessibilityCraft, motion: motionCraft, originality: originalityCraft };

// scoreReading(reading) -> { scored: true, methodVersion, overall, crafts, weights, extractor }
//                       or { scored: false, methodVersion, reason, detail }
export function scoreReading(reading) {
  const refused = refusal(reading);
  if (refused) return { scored: false, methodVersion: METHOD_VERSION, ...refused };

  const crafts = {};
  let weightSum = 0;
  let total = 0;
  for (const c of CRAFTS) {
    const craft = BUILD[c.id](reading);
    crafts[c.id] = { id: c.id, measured: craft.score !== null, ...craft };
    if (craft.score !== null) { weightSum += c.weight; total += craft.score * c.weight; }
  }
  // Motion is the one craft a scored site can lack (a page with no
  // transitions). It is left out and the rest carry the
  // score; it is never counted as zero or as full marks.
  const weights = Object.fromEntries(CRAFTS.map((c) => [c.id, crafts[c.id].measured ? round1((c.weight / weightSum) * 100) : 0]));
  return {
    scored: true,
    methodVersion: METHOD_VERSION,
    overall: round1(total / weightSum),
    crafts,
    weights,
    extractor: { overall: reading.score.overall, grade: reading.score.grade, issues: reading.score.issues },
  };
}
