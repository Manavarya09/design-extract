// analyzeSheets(sheets, options) -> Design Debt report.
//
// sheets: [{ name, text, lang? }]  CSS text from a page's stylesheets or from
// source files. Pure and offline; the CLI and the hosted app both call it.

import { parseCss, specificity, specWeight } from './css.js';
import { readDeclaration, varRefs } from './values.js';
import { parseColor, deltaE as deltaEHex } from '../check/color.js';
import {
  clusterColors, clusterLengths, clusterFamilies, colorFamily, proposeColorName, proposeLengthName, DEFAULT_DELTA_E,
} from './cluster.js';
import { emptyStats, scoreStats, applyEffect, applyEffects, categoryCoverage } from './score.js';

export const REPORT_KIND = 'designlang.debt';
const MAX_ITEMS_PER_GROUP = 4000;
const IGNORED_VAR = /^--(tw|webkit|moz|ms)-/;

const clean = (s, max = 120) => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

function lengthRoleOf(name) {
  if (/radius|rounded/.test(name)) return 'radius';
  if (/font-size|(^|-)text-|(^|-)fs-|type-size/.test(name)) return 'size';
  if (/spac|space|gap|pad|margin|inset|size/.test(name)) return 'spacing';
  return null;
}

function newGroup() { return new Map(); }
function bump(map, key, init, where) {
  let e = map.get(key);
  if (!e) {
    if (map.size >= MAX_ITEMS_PER_GROUP) return null;
    e = { key, count: 0, where: new Map(), ...init };
    map.set(key, e);
  }
  e.count++;
  if (where && (e.where.size < 4 || e.where.has(where))) e.where.set(where, (e.where.get(where) || 0) + 1);
  return e;
}

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const familyNoun = (f) => (f === 'gray' ? 'greys' : `${f}s`);

export function analyzeSheets(sheets, options = {}) {
  const deltaE = Number.isFinite(options.deltaE) ? options.deltaE : DEFAULT_DELTA_E;
  const stats = emptyStats();

  const groups = { color: newGroup(), spacing: newGroup(), radius: newGroup(), size: newGroup(), family: newGroup() };
  const defs = new Map();            // --name -> { name, value, selector, sheet }
  const refs = new Set();
  const selectors = [];              // { selector, spec, weight, important, decls, sheet }
  const sheetInfo = [];
  let ruleCount = 0;
  let declCount = 0;
  let defDecls = 0;

  for (const sheet of sheets) {
    const lang = sheet.lang || 'css';
    const { rules, decls } = parseCss(sheet.text, { lang, sheet: sheet.name });
    ruleCount += rules.length;
    declCount += decls.length;
    sheetInfo.push({ name: clean(sheet.name, 200), bytes: String(sheet.text || '').length, rules: rules.length, declarations: decls.length });

    for (const r of rules) {
      for (const sel of r.selectors) {
        const sp = specificity(sel);
        selectors.push({ selector: clean(sel), spec: sp, weight: specWeight(sp), important: r.important, decls: r.declCount, sheet: sheet.name });
      }
    }

    for (const d of decls) {
      for (const name of varRefs(d.value)) refs.add(name);
      const isDef = d.prop.startsWith('--') || d.prop[0] === '$' || (d.prop[0] === '@' && lang === 'less');
      if (isDef) {
        defDecls++;
        if (d.prop.startsWith('--') && !defs.has(d.prop)) defs.set(d.prop, { name: d.prop, value: clean(d.value, 100), selector: clean(d.selector, 60), sheet: sheet.name });
        continue;
      }
      if (d.opaque) continue;
      const where = clean(d.selector.split(',')[0], 80);
      for (const lit of readDeclaration(d.prop, d.value)) {
        const cat = lit.category;
        stats.cats[cat][lit.token ? 'tokenised' : 'hardcoded']++;
        if (lit.token) continue;
        if (cat === 'color') bump(groups.color, lit.key, { hex: lit.hex, alpha: lit.alpha, display: lit.key }, where);
        else if (cat === 'spacing') bump(groups.spacing, lit.key, { px: lit.px, display: `${lit.px}px` }, where);
        else if (cat === 'radius') bump(groups.radius, lit.key, { px: lit.px, display: `${lit.px}px` }, where);
        else if (lit.sub === 'size') bump(groups.size, lit.key, { px: lit.px, display: `${lit.px}px` }, where);
        else bump(groups.family, lit.key, { display: lit.value }, where);
      }
      if (d.important) stats.spec.important++;
    }
  }
  // Every non-variable declaration counts toward the !important rate.
  stats.spec.decls = Math.max(0, declCount - defDecls);

  // ---- tokens that already exist --------------------------------------------
  const existing = { color: new Map(), spacing: new Map(), radius: new Map(), size: new Map(), family: new Map() };
  const taken = new Set(defs.keys());
  for (const def of defs.values()) {
    const c = parseColor(def.value);
    if (c) { const k = c.alpha < 1 ? `${c.hex}/${Math.round(c.alpha * 100) / 100}` : c.hex; if (!existing.color.has(k)) existing.color.set(k, def.name); continue; }
    const len = /^(-?\d*\.?\d+)(px|rem|em)$/i.exec(def.value);
    if (len) {
      const role = lengthRoleOf(def.name);
      if (role) {
        const px = Math.round(parseFloat(len[1]) * (len[2].toLowerCase() === 'px' ? 1 : 16) * 100) / 100;
        if (!existing[role].has(String(px))) existing[role].set(String(px), def.name);
      }
      continue;
    }
    if (/^--font(-family)?-(?!size|weight|line|style)/.test(def.name) || /family/.test(def.name)) {
      const fam = def.value.split(',')[0].trim().replace(/^["']|["']$/g, '').toLowerCase();
      if (fam && !existing.family.has(fam)) existing.family.set(fam, def.name);
    }
  }

  // ---- clusters --------------------------------------------------------------
  const cl = {
    color: clusterColors([...groups.color.values()], deltaE),
    spacing: clusterLengths([...groups.spacing.values()]),
    radius: clusterLengths([...groups.radius.values()]),
    size: clusterLengths([...groups.size.values()]),
    family: clusterFamilies([...groups.family.values()]),
  };
  const catOf = { color: 'color', spacing: 'spacing', radius: 'radius', size: 'type', family: 'type' };
  for (const g of Object.keys(cl)) {
    const c = stats.cats[catOf[g]];
    c.distinct += groups[g].size;
    c.ideal += cl[g].length;
  }

  // ---- variables -------------------------------------------------------------
  const unused = [...defs.values()].filter((d) => !refs.has(d.name) && !IGNORED_VAR.test(d.name));
  stats.vars.defined = [...defs.values()].filter((d) => !IGNORED_VAR.test(d.name)).length;
  stats.vars.unused = unused.length;

  // ---- specificity -----------------------------------------------------------
  const isHigh = (s) => s.spec[0] >= 1 || s.spec[1] >= 4 || (s.spec[1] >= 3 && s.spec[2] >= 2);
  stats.spec.selectors = selectors.length;
  const highSel = selectors.filter(isHigh);
  stats.spec.high = highSel.length;
  stats.spec.ids = selectors.filter((s) => s.spec[0] >= 1).length;

  const specHotspots = [...highSel].sort((a, b) => b.weight - a.weight || a.selector.localeCompare(b.selector)).slice(0, 10)
    .map((s) => ({ selector: s.selector, specificity: s.spec.join(','), declarations: s.decls, sheet: clean(s.sheet, 120) }));
  const impMap = new Map();
  for (const s of selectors) {
    if (!s.important) continue;
    const e = impMap.get(s.selector) || { selector: s.selector, count: 0, sheet: clean(s.sheet, 120) };
    e.count += s.important;
    impMap.set(s.selector, e);
  }
  const importantHotspots = [...impMap.values()].sort((a, b) => b.count - a.count || a.selector.localeCompare(b.selector)).slice(0, 10);

  // ---- duplicates & plan -----------------------------------------------------
  const names = new Set(taken);
  const items = [];

  function describeCluster(kind, g) {
    const exact = (m) => (kind === 'family' ? existing.family.get(m.key) : existing[kind].get(kind === 'color' ? m.key : String(m.px)));
    const matched = g.members.map(exact).find(Boolean) || null;
    let token = matched;
    if (!token) {
      token = kind === 'color' ? (g.rep.alpha === 1 ? proposeColorName(g.rep.hex, names) : null)
        : kind === 'family' ? null
          : proposeLengthName(kind === 'spacing' ? 'space' : kind === 'radius' ? 'radius' : 'font-size', g.rep.px, names);
      if (kind === 'family') token = proposeLengthName('font', g.rep.key.replace(/[^a-z0-9]+/g, '-'), names);
    }
    return {
      value: g.rep.display,
      token,
      isNew: !matched,
      uses: g.count,
      replaces: g.members.length,
      maxDeltaE: g.maxDeltaE ?? 0,
      members: g.members.map((m) => ({ value: m.display, uses: m.count, ...(kind === 'color' && m.hex && g.rep.hex ? { deltaE: Math.round(deltaEHex(g.rep.hex, m.hex) * 10) / 10 } : {}) })),
    };
  }

  const KIND_LABEL = {
    color: ['colour', 'colours'], spacing: ['spacing value', 'spacing values'], radius: ['radius value', 'radius values'],
    size: ['font size', 'font sizes'], family: ['font stack', 'font stacks'],
  };

  const duplicateGroups = {};
  for (const kind of Object.keys(cl)) {
    const described = cl[kind].map((g) => ({ g, d: describeCluster(kind, g) }));
    duplicateGroups[kind] = described.filter(({ g }) => g.members.length > 1).sort((a, b) => b.g.count - a.g.count).slice(0, 20).map(({ d }) => d);

    // 1) clusters that already match an existing token, 2) multi-member merges, 3) repeated singles
    const useExisting = described.filter(({ d }) => !d.isNew);
    const merges = described.filter(({ g, d }) => d.isNew && g.members.length > 1);
    const repeated = described.filter(({ g, d }) => d.isNew && g.members.length === 1 && g.count >= 3);
    const cat = catOf[kind];

    const effectOf = (list) => ({
      type: 'tokenise', category: cat,
      uses: list.reduce((n, { g }) => n + g.count, 0),
      values: list.reduce((n, { g }) => n + g.members.length, 0),
      groups: list.length,
    });
    const preview = (list) => ({
      from: list.flatMap(({ d }) => d.members).sort((a, b) => b.uses - a.uses).slice(0, 24),
      to: list.map(({ d }) => ({ value: d.value, token: d.token, isNew: d.isNew, uses: d.uses, replaces: d.replaces })).slice(0, 12),
    });
    const push = (id, title, list, extra = {}) => {
      if (!list.length) return;
      const effect = effectOf(list);
      items.push({ id, kind: extra.type || 'tokenise', category: cat, title, uses: effect.uses, values: effect.values, tokens: list.length, auto: true, ...preview(list), effect });
    };

    if (kind === 'color') {
      const byFamily = new Map();
      for (const x of merges) {
        const f = x.g.rep.alpha === 1 ? colorFamily(x.g.rep.hex).family : 'translucent';
        byFamily.set(f, [...(byFamily.get(f) || []), x]);
      }
      for (const [fam, list] of byFamily) {
        const values = list.reduce((n, { g }) => n + g.members.length, 0);
        push(`merge-color-${fam}`, `Merge ${values} ${fam === 'translucent' ? 'translucent colours' : familyNoun(fam)} into ${plural(list.length, 'token')}`, list, { type: 'merge' });
      }
    } else if (merges.length) {
      const values = merges.reduce((n, { g }) => n + g.members.length, 0);
      const noun = kind === 'family' ? 'font stacks' : KIND_LABEL[kind][1];
      push(`merge-${kind}`, `Merge ${values} ${noun} into ${plural(merges.length, kind === 'family' ? 'family' : 'step')}`, merges, { type: 'merge' });
    }
    if (useExisting.length) {
      const uses = useExisting.reduce((n, { g }) => n + g.count, 0);
      push(`existing-${kind}`, `Use the tokens you already have for ${uses} hardcoded ${KIND_LABEL[kind][uses === 1 ? 0 : 1]}`, useExisting, { type: 'use-existing' });
    }
    if (repeated.length) {
      const uses = repeated.reduce((n, { g }) => n + g.count, 0);
      push(`tokenise-${kind}`, `Add tokens for ${repeated.length} repeated ${KIND_LABEL[kind][repeated.length === 1 ? 0 : 1]} (${uses} uses)`, repeated, { type: 'tokenise' });
    }
  }

  if (unused.length) {
    items.push({
      id: 'unused-vars', kind: 'unused-vars', category: 'variables', title: `Remove ${plural(unused.length, 'unused CSS variable')}`, uses: 0, values: unused.length, tokens: 0, auto: true,
      from: unused.slice(0, 24).map((u) => ({ value: u.name, uses: 0 })), to: [],
      effect: { type: 'unused-vars', count: unused.length },
    });
  }
  const importantTotal = importantHotspots.reduce((n, h) => n + h.count, 0);
  if (stats.spec.important > 0) {
    items.push({
      id: 'important', kind: 'important', category: 'specificity', title: `Remove ${stats.spec.important} !important from ${plural(impMap.size, 'selector')}`, uses: stats.spec.important, values: impMap.size, tokens: 0, auto: false,
      from: importantHotspots.slice(0, 8).map((h) => ({ value: h.selector, uses: h.count })), to: [],
      effect: { type: 'important', count: stats.spec.important }, note: importantTotal < stats.spec.important ? 'Top selectors shown.' : undefined,
    });
  }
  if (stats.spec.high > 0) {
    items.push({
      id: 'flatten', kind: 'flatten', category: 'specificity', title: `Flatten ${plural(stats.spec.high, 'high-specificity selector')}`, uses: stats.spec.high, values: stats.spec.high, tokens: 0, auto: false,
      from: specHotspots.slice(0, 8).map((h) => ({ value: h.selector, uses: h.declarations })), to: [],
      effect: { type: 'flatten', count: stats.spec.high, ids: stats.spec.ids },
    });
  }

  const base = scoreStats(stats);
  for (const it of items) {
    const after = scoreStats(applyEffect(stats, it.effect));
    it.gain = base.score == null || after.score == null ? 0 : Math.max(0, after.score - base.score);
  }
  items.sort((a, b) => b.gain - a.gain || b.uses - a.uses || a.id.localeCompare(b.id));
  const plan = items.slice(0, 14).map((it, i) => ({ rank: i + 1, ...it }));
  const autoAfter = scoreStats(applyEffects(stats, plan.filter((p) => p.auto).map((p) => p.effect)));

  const cats = Object.fromEntries(Object.entries(stats.cats).map(([k, c]) => [k, {
    tokenised: c.tokenised, hardcoded: c.hardcoded, coverage: categoryCoverage(c), distinct: c.distinct, afterMerge: c.ideal,
  }]));

  return {
    kind: REPORT_KIND,
    v: 1,
    score: base.score,
    grade: base.grade,
    parts: base.parts,
    projected: { score: autoAfter.score, grade: autoAfter.grade, parts: autoAfter.parts },
    categories: cats,
    duplicates: duplicateGroups,
    hotspots: { specificity: specHotspots, important: importantHotspots },
    variables: {
      defined: stats.vars.defined, unusedCount: unused.length,
      unused: unused.slice(0, 40).map((u) => ({ name: u.name, value: u.value })),
    },
    specificity: { selectors: selectors.length, high: stats.spec.high, ids: stats.spec.ids, important: stats.spec.important, declarations: stats.spec.decls },
    plan,
    totals: { sheets: sheetInfo.length, rules: ruleCount, declarations: declCount, bytes: sheetInfo.reduce((n, s) => n + s.bytes, 0) },
    sheets: sheetInfo.slice(0, 30),
    options: { deltaE },
    stats,
  };
}

