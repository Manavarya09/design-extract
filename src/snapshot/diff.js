// Snapshot diff: matching, thresholds, severity and drift score
// (plan sections 6.2 and 6.3). Deterministic, no I/O.

import { deltaE, matchColors } from './color.js';
import {
  COLOR, FONT, SPACING, WEIGHTS, ROLE_COLORS, SHADOW, COMPONENT,
  maxSeverity, lengthsEqual, durationsEqual, countsEqual, shadowDistance, shadowsEqual,
} from './noise.js';
import { round1 } from './normalize.js';
import { diffStack, stackLine } from '../stack-xray/snapshot.js';
import { getSignatures, nameOf } from '../stack-xray/engine.js';

const SEV_ORDER = { major: 0, minor: 1, patch: 2 };
const CAT_ORDER = ['colors', 'type', 'spacing', 'shape', 'motion', 'components', 'tokens', 'stack'];

const px = n => `${n}px`;
const ratio = (num, den) => (den > 0 ? num / den : 0);
const clamp01 = n => Math.max(0, Math.min(1, n));

function change(key, category, kind, severity, from, to, extra) {
  const c = { key, category, kind, severity, from: from ?? null, to: to ?? null };
  if (extra && extra.deltaE != null) c.deltaE = Math.round(extra.deltaE * 10) / 10;
  if (extra && extra.reassigned) c.reassigned = true;
  return c;
}

// One-to-one greedy matching of numbers under an equality predicate, closest first.
function matchNumbers(a, b, eq) {
  const pairs = [];
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) if (eq(a[i], b[j])) pairs.push({ i, j, d: Math.abs(a[i] - b[j]) });
  }
  pairs.sort((p, q) => p.d - q.d || p.i - q.i || p.j - q.j);
  const ua = new Set(), ub = new Set();
  let matched = 0;
  for (const p of pairs) {
    if (ua.has(p.i) || ub.has(p.j)) continue;
    ua.add(p.i); ub.add(p.j); matched++;
  }
  return {
    matched,
    unmatchedA: a.filter((_, i) => !ua.has(i)),
    unmatchedB: b.filter((_, j) => !ub.has(j)),
  };
}

// ---------------------------------------------------------------- colours

const RANKED_ROLES = new Set(['secondary', 'accent']);
const ROLE_WEIGHT = { primary: 0.5, text: 0.3, background: 0.3, secondary: 0.15, accent: 0.15 };

// Is this colour painted on the page in that snapshot (palette or any role)?
function onPage(snapshot, hex) {
  const roles = Object.values(snapshot.roles || {}).filter(v => typeof v === 'string' && v.startsWith('#'));
  return [...(snapshot.colors || []).map(c => c.hex), ...roles].some(h => deltaE(h, hex) < COLOR.tweak);
}

function paletteWeight(c) { return (c.share || 0) + 0.005; }

function diffColors(a, b) {
  const changes = [], suppressed = [];
  const ra = a.roles || {}, rb = b.roles || {};

  // Role colours: any shift of dE >= 1 is major; gaining or losing a role is major.
  // Secondary and accent are ranked picks among the page's colours, so when
  // page content varies (booking.com's deals block, an A/B hero) the ranking
  // can hand the role to a colour that was on the page all along. That is a
  // reassignment, not a new colour: minor, and tagged so the UI can say so.
  const roleItems = [];
  for (const role of ROLE_COLORS) {
    const from = ra[role] || null, to = rb[role] || null;
    if (!from && !to) continue;
    const key = `colors.role.${role}`;
    const reassigned = RANKED_ROLES.has(role)
      && (!to || onPage(a, to)) && (!from || onPage(b, from));
    const sev = reassigned ? 'minor' : 'major';
    const tag = reassigned ? { reassigned: true } : null;
    if (from && !to) { changes.push(change(key, 'colors', 'removed', sev, from, null, tag)); roleItems.push([role, reassigned ? 1 : 0]); continue; }
    if (!from && to) { changes.push(change(key, 'colors', 'added', sev, null, to, tag)); roleItems.push([role, reassigned ? 1 : 0]); continue; }
    const de = deltaE(from, to);
    if (de < COLOR.equal) { roleItems.push([role, 1]); continue; }
    changes.push(change(key, 'colors', 'changed', sev, from, to, { deltaE: de, ...tag }));
    roleItems.push([role, reassigned ? 1 : clamp01(1 - de / COLOR.changed)]);
  }

  // Surface is a role in the snapshot but not one of the five alerting roles.
  {
    const from = ra.surface || null, to = rb.surface || null;
    const key = 'colors.role.surface';
    if (from && !to) changes.push(change(key, 'colors', 'removed', 'minor', from, null));
    else if (!from && to) changes.push(change(key, 'colors', 'added', 'minor', null, to));
    else if (from && to) {
      const de = deltaE(from, to);
      if (de >= COLOR.tweak) changes.push(change(key, 'colors', 'changed', 'minor', from, to, { deltaE: de }));
      else if (de >= COLOR.equal) changes.push(change(key, 'colors', 'changed', 'patch', from, to, { deltaE: de }));
    }
  }

  // Palette. Role colours are reported through their role, so they are left out here.
  const roleHexes = new Set();
  for (const r of ROLE_COLORS) { if (ra[r]) roleHexes.add(ra[r]); if (rb[r]) roleHexes.add(rb[r]); }
  const palA = (a.colors || []).filter(c => !roleHexes.has(c.hex));
  const palB = (b.colors || []).filter(c => !roleHexes.has(c.hex));
  const m = matchColors(palA, palB, { maxDe: COLOR.changed, get: c => c.hex });

  for (const { a: ca, b: cb, deltaE: de } of m.matches) {
    if (de < COLOR.equal) continue;
    const share = Math.max(ca.share || 0, cb.share || 0);
    const key = `colors.palette:${ca.hex}`;
    if (de < COLOR.tweak) {
      if (share >= COLOR.tweakMinShare) changes.push(change(key, 'colors', 'changed', 'patch', ca.hex, cb.hex, { deltaE: de }));
      else suppressed.push({ key, reason: 'tweak-below-share-threshold' });
    } else {
      changes.push(change(key, 'colors', 'changed', 'minor', ca.hex, cb.hex, { deltaE: de }));
    }
  }
  const meaningful = c => (c.share || 0) >= COLOR.addRemoveMinShare || (c.count || 0) >= COLOR.addRemoveMinCount;
  for (const c of m.unmatchedA) {
    const key = `colors.palette:${c.hex}`;
    if (meaningful(c)) changes.push(change(key, 'colors', 'removed', 'minor', c.hex, null));
    else suppressed.push({ key, reason: 'below-share-threshold' });
  }
  for (const c of m.unmatchedB) {
    const key = `colors.palette:${c.hex}`;
    if (meaningful(c)) changes.push(change(key, 'colors', 'added', 'minor', null, c.hex));
    else suppressed.push({ key, reason: 'below-share-threshold' });
  }

  // Score: weighted by area share over the whole palette (roles included),
  // plus the role colours. Equal colours score 1, nearby ones partially.
  const all = matchColors(a.colors || [], b.colors || [], { maxDe: COLOR.changed, get: c => c.hex });
  let num = 0, den = 0;
  for (const { a: ca, b: cb, deltaE: de } of all.matches) {
    const w = Math.max(paletteWeight(ca), paletteWeight(cb));
    den += w; num += w * (de < COLOR.equal ? 1 : clamp01(1 - de / COLOR.changed));
  }
  for (const c of [...all.unmatchedA, ...all.unmatchedB]) den += paletteWeight(c);
  // A role weighs like a visible share of the page: the primary colour moving is
  // a rebrand even when buttons cover 0.3% of it (a local stripe.com rebrand
  // scored 4 of 100 at a flat 0.1). A reassigned role painted nothing new.
  for (const [role, s] of roleItems) { const w = ROLE_WEIGHT[role] ?? 0.1; den += w; num += w * s; }
  return { changes, suppressed, d: den ? 1 - num / den : 0 };
}

// ------------------------------------------------------------------ type

function diffType(a, b) {
  const changes = [], suppressed = [];
  const ra = a.roles || {}, rb = b.roles || {};

  let roleMismatch = 0, roleCount = 0;
  for (const [role, label] of [['fontHeading', 'heading'], ['fontBody', 'body']]) {
    const from = ra[role] || null, to = rb[role] || null;
    if (!from && !to) continue;
    roleCount++;
    if (from === to) continue;
    roleMismatch++;
    const kind = !from ? 'added' : !to ? 'removed' : 'changed';
    changes.push(change(`font.${label}`, 'type', kind, 'major', from, to));
  }

  // Set add/remove, only for a real share and not for the role fonts above.
  const roleFonts = new Set([ra.fontHeading, ra.fontBody, rb.fontHeading, rb.fontBody].filter(Boolean));
  const fa = new Map((a.fonts || []).map(f => [f.family, f.share || 0]));
  const fb = new Map((b.fonts || []).map(f => [f.family, f.share || 0]));
  let overlap = 0, totalA = 0, totalB = 0;
  for (const s of fa.values()) totalA += s;
  for (const s of fb.values()) totalB += s;
  for (const [family, share] of fa) {
    if (fb.has(family)) { overlap += Math.min(share, fb.get(family)); continue; }
    const key = `font.family:${family}`;
    if (roleFonts.has(family)) suppressed.push({ key, reason: 'covered-by-role-font' });
    else if (share >= FONT.minShare) changes.push(change(key, 'type', 'removed', 'minor', family, null));
    else suppressed.push({ key, reason: 'below-share-threshold' });
  }
  for (const [family, share] of fb) {
    if (fa.has(family)) continue;
    const key = `font.family:${family}`;
    if (roleFonts.has(family)) suppressed.push({ key, reason: 'covered-by-role-font' });
    else if (share >= FONT.minShare) changes.push(change(key, 'type', 'added', 'minor', null, family));
    else suppressed.push({ key, reason: 'below-share-threshold' });
  }

  // Role sizes: "H1 48px -> 72px" is what a person notices, so it is
  // reported as itself (minor) and the scale values it moved are not repeated.
  const tra = a.typeRoles || {}, trb = b.typeRoles || {};
  const movedSizes = new Set();
  let roleSizeN = 0, roleSizeD = 0;
  if (a.typeRoles && b.typeRoles) {
    for (const role of ['h1', 'h2', 'h3', 'body']) {
      const from = tra[role] ?? null, to = trb[role] ?? null;
      if (from == null || to == null) continue;
      roleSizeN++;
      if (lengthsEqual(from, to)) continue;
      roleSizeD++;
      changes.push(change(`type.size.${role}`, 'type', 'changed', 'minor', from, to));
      movedSizes.add(from); movedSizes.add(to);
    }
  }

  // Font-size scale.
  const sz = matchNumbers(a.sizes || [], b.sizes || [], lengthsEqual);
  for (const list of [sz.unmatchedA, sz.unmatchedB]) {
    for (let i = list.length - 1; i >= 0; i--) {
      if (movedSizes.has(list[i])) { suppressed.push({ key: `sizes.value:${list[i]}`, reason: 'covered-by-role-size' }); list.splice(i, 1); }
    }
  }
  for (const v of sz.unmatchedA) changes.push(change(`sizes.value:${v}`, 'type', 'removed', 'patch', v, null));
  for (const v of sz.unmatchedB) changes.push(change(`sizes.value:${v}`, 'type', 'added', 'patch', null, v));

  const dRoles = roleCount ? roleMismatch / roleCount : 0;
  const dSet = Math.max(totalA, totalB) > 0 ? 1 - overlap / Math.max(totalA, totalB) : 0;
  const dSizes = 1 - ratio(sz.matched, sz.matched + sz.unmatchedA.length + sz.unmatchedB.length) || 0;
  const dRoleSizes = roleSizeN ? roleSizeD / roleSizeN : 0;
  const d = 0.4 * dRoles + 0.2 * dSet + 0.2 * (sz.matched + sz.unmatchedA.length + sz.unmatchedB.length ? dSizes : 0) + 0.2 * dRoleSizes;
  return { changes, suppressed, d };
}

// --------------------------------------------------------------- spacing

function diffSpacing(a, b) {
  const changes = [], suppressed = [];
  const sa = a.spacing || {}, sb = b.spacing || {};
  const ba = sa.base ?? null, bb = sb.base ?? null;

  let baseChanged = false, dBase = 0;
  if (ba != null && bb != null) {
    if (ba !== bb) { baseChanged = true; dBase = 1; changes.push(change('spacing.base', 'spacing', 'changed', 'major', ba, bb)); }
  } else if (ba != null || bb != null) {
    dBase = 1;
    changes.push(change('spacing.base', 'spacing', ba == null ? 'added' : 'removed', 'minor', ba, bb));
  }

  const sc = matchNumbers(sa.scale || [], sb.scale || [], lengthsEqual);
  const differ = Math.max(sc.unmatchedA.length, sc.unmatchedB.length);
  let ua = sc.unmatchedA.length, ub = sc.unmatchedB.length;
  if (differ > 0 && differ < SPACING.minUnmatched && !baseChanged) {
    // Responsive pages and A/B tests move one value at a time; real redesigns move many.
    for (const v of sc.unmatchedA) suppressed.push({ key: `spacing.value:${v}`, reason: 'single-spacing-value' });
    for (const v of sc.unmatchedB) suppressed.push({ key: `spacing.value:${v}`, reason: 'single-spacing-value' });
    ua = 0; ub = 0;
  } else {
    for (const v of sc.unmatchedA) changes.push(change(`spacing.value:${v}`, 'spacing', 'removed', 'patch', v, null));
    for (const v of sc.unmatchedB) changes.push(change(`spacing.value:${v}`, 'spacing', 'added', 'patch', null, v));
  }
  const n = sc.matched + ua + ub;
  const dScale = n ? (ua + ub) / n : 0;
  const hasBase = ba != null || bb != null;
  return { changes, suppressed, d: hasBase ? 0.3 * dBase + 0.7 * dScale : dScale };
}

// ----------------------------------------------------------------- shape

function shadowId(s) {
  const l = s.layers[0] || {};
  return `${l.x ?? 0}_${l.y ?? 0}_${l.blur ?? 0}_${l.spread ?? 0}${s.layers.length > 1 ? `x${s.layers.length}` : ''}`;
}

function incidentalComponent(a, b, name) {
  const n = Math.max(a.components?.[name] || 0, b.components?.[name] || 0);
  return n < COMPONENT.minPresence;
}

function diffShape(a, b) {
  const changes = [], suppressed = [];
  const parts = [];

  // Radii.
  const rd = matchNumbers(a.radii || [], b.radii || [], lengthsEqual);
  for (const v of rd.unmatchedA) changes.push(change(`radii.value:${v}`, 'shape', 'removed', 'minor', v, null));
  for (const v of rd.unmatchedB) changes.push(change(`radii.value:${v}`, 'shape', 'added', 'minor', null, v));
  const rn = rd.matched + rd.unmatchedA.length + rd.unmatchedB.length;
  if (rn) parts.push(1 - rd.matched / rn);

  // Component radii (button radius 8px -> 12px).
  const csa = a.componentStyles || {}, csb = b.componentStyles || {};
  const names = [...new Set([...Object.keys(csa), ...Object.keys(csb)])].sort();
  let cn = 0, cd = 0;
  for (const name of names) {
    const from = csa[name]?.radius ?? null, to = csb[name]?.radius ?? null;
    if (from == null && to == null) continue;
    cn++;
    if (from != null && to != null && lengthsEqual(from, to)) continue;
    const kind = from == null ? 'added' : to == null ? 'removed' : 'changed';
    if (kind !== 'changed' && incidentalComponent(a, b, name)) {
      suppressed.push({ key: `components.${name}.radius`, reason: 'incidental-component' });
      continue;
    }
    cd++;
    changes.push(change(`components.${name}.radius`, 'shape', kind, 'minor', from, to));
  }
  if (cn) parts.push(cd / cn);

  // Shadows: equal ones cancel, near ones pair up as "changed", the rest add/remove.
  const sa = (a.shadows || []).map(s => ({ ...s })), sb = (b.shadows || []).map(s => ({ ...s }));
  const restA = [], usedB = new Set();
  let same = 0;
  for (const s of sa) {
    const j = sb.findIndex((t, idx) => !usedB.has(idx) && shadowsEqual(s, t));
    if (j >= 0) { usedB.add(j); same++; } else restA.push(s);
  }
  let restB = sb.filter((_, idx) => !usedB.has(idx));
  const pairs = [];
  for (let i = 0; i < restA.length; i++) {
    for (let j = 0; j < restB.length; j++) {
      const d = shadowDistance(restA[i], restB[j]);
      if (d && d.total <= SHADOW.pairMax) pairs.push({ i, j, total: d.total });
    }
  }
  pairs.sort((p, q) => p.total - q.total || p.i - q.i || p.j - q.j);
  const pa = new Set(), pb = new Set();
  let changedShadows = 0;
  for (const p of pairs) {
    if (pa.has(p.i) || pb.has(p.j)) continue;
    pa.add(p.i); pb.add(p.j); changedShadows++;
    changes.push(change(`shadows.${shadowId(restA[p.i])}`, 'shape', 'changed', 'minor', restA[p.i], restB[p.j]));
  }
  let removedShadows = 0, addedShadows = 0;
  // A shadow painted on a single element comes and goes with page content
  // (one promo card, one open menu). Its appearing or vanishing is held back;
  // shadows from snapshots without usage counts are always reported.
  const incidental = sh => sh.n != null && sh.n < SHADOW.minUses;
  restA.forEach((s, i) => {
    if (pa.has(i)) return;
    if (incidental(s)) { suppressed.push({ key: `shadows.${shadowId(s)}`, reason: 'incidental-shadow' }); return; }
    removedShadows++; changes.push(change(`shadows.${shadowId(s)}`, 'shape', 'removed', 'minor', s, null));
  });
  restB.forEach((s, j) => {
    if (pb.has(j)) return;
    if (incidental(s)) { suppressed.push({ key: `shadows.${shadowId(s)}`, reason: 'incidental-shadow' }); return; }
    addedShadows++; changes.push(change(`shadows.${shadowId(s)}`, 'shape', 'added', 'minor', null, s));
  });
  const shn = same + changedShadows + removedShadows + addedShadows;
  if (shn) parts.push((changedShadows + removedShadows + addedShadows) / shn);

  return { changes, suppressed, d: parts.length ? parts.reduce((x, y) => x + y, 0) / parts.length : 0 };
}

// ---------------------------------------------------------------- motion

function diffMotion(a, b) {
  const changes = [], suppressed = [];
  const ma = a.motion || {}, mb = b.motion || {};
  const du = matchNumbers(ma.durations || [], mb.durations || [], durationsEqual);
  for (const v of du.unmatchedA) changes.push(change(`motion.duration:${v}`, 'motion', 'removed', 'patch', v, null));
  for (const v of du.unmatchedB) changes.push(change(`motion.duration:${v}`, 'motion', 'added', 'patch', null, v));

  const ea = new Set(ma.easings || []), eb = new Set(mb.easings || []);
  let eq = 0;
  for (const e of [...ea].sort()) {
    if (eb.has(e)) eq++;
    else changes.push(change(`motion.easing:${e}`, 'motion', 'removed', 'patch', e, null));
  }
  for (const e of [...eb].sort()) if (!ea.has(e)) changes.push(change(`motion.easing:${e}`, 'motion', 'added', 'patch', null, e));

  const dn = du.matched + du.unmatchedA.length + du.unmatchedB.length;
  const en = eq + [...ea].filter(e => !eb.has(e)).length + [...eb].filter(e => !ea.has(e)).length;
  const parts = [];
  if (dn) parts.push(1 - du.matched / dn);
  if (en) parts.push(1 - eq / en);
  return { changes, suppressed, d: parts.length ? parts.reduce((x, y) => x + y, 0) / parts.length : 0 };
}

// ------------------------------------------------------------ components

function diffComponents(a, b) {
  const changes = [], suppressed = [];
  const ca = a.components || {}, cb = b.components || {};
  const names = [...new Set([...Object.keys(ca), ...Object.keys(cb)])].sort();
  let differing = 0;
  for (const name of names) {
    const from = ca[name] ?? 0, to = cb[name] ?? 0;
    const key = `components.${name}`;
    if ((!from || !to) && incidentalComponent(a, b, name)) {
      if (from || to) suppressed.push({ key, reason: 'incidental-component' });
      continue;
    }
    if (!from && to) { differing++; changes.push(change(key, 'components', 'added', 'major', null, to)); }
    else if (from && !to) { differing++; changes.push(change(key, 'components', 'removed', 'major', from, null)); }
    else if (!countsEqual(from, to)) { differing++; changes.push(change(key, 'components', 'changed', 'patch', from, to)); }
  }
  return { changes, suppressed, d: names.length ? differing / names.length : 0 };
}

// ---------------------------------------------------------------- tokens

// Only named tokens are compared; index-keyed ones (s0, r1, bg2) shift whenever
// a scale does and carry no identity. Values are compared elsewhere, so this
// pass only asks whether a named token exists, or was merely renamed.
function namedTokens(snapshot) {
  const out = {};
  for (const [path, t] of Object.entries(snapshot.tokens || {})) {
    if (!(path.startsWith('primitive.fontSize.') || path.startsWith('semantic.color.'))) continue;
    if (typeof t.value === 'string' && t.value.startsWith('{')) continue;   // alias, not a value
    out[path] = t;
  }
  return out;
}

function tokenValuesEqual(x, y) {
  if (x.type !== y.type) return false;
  if (x.type === 'color') return deltaE(x.value, y.value) < COLOR.equal;
  return JSON.stringify(x.value) === JSON.stringify(y.value);
}

function diffTokens(a, b) {
  const changes = [], suppressed = [];
  const ta = namedTokens(a), tb = namedTokens(b);
  const gone = Object.keys(ta).filter(p => !(p in tb)).sort();
  const fresh = Object.keys(tb).filter(p => !(p in ta)).sort();
  const taken = new Set();
  for (const p of gone) {
    const j = fresh.find(q => !taken.has(q) && tokenValuesEqual(ta[p], tb[q]));
    if (j) { taken.add(j); suppressed.push({ key: `tokens.${p}`, reason: `renamed-to:${j}` }); }
    else changes.push(change(`tokens.${p}`, 'tokens', 'removed', 'patch', ta[p].value, null));
  }
  for (const q of fresh) if (!taken.has(q)) changes.push(change(`tokens.${q}`, 'tokens', 'added', 'patch', null, tb[q].value));
  return { changes, suppressed, d: 0 };
}

// ------------------------------------------------------------------ main

const SECTIONS = [
  ['colors', diffColors, 'colors'],
  ['type', diffType, 'type'],
  ['spacing', diffSpacing, 'spacing'],
  ['shape', diffShape, 'shape'],
  ['motion', diffMotion, 'motion'],
  ['components', diffComponents, 'components'],
  ['tokens', diffTokens, null],
  ['stack', (a, b) => ({ changes: diffStack(a.stack, b.stack), suppressed: [], d: 0 }), null],   // Stack X-ray: changes only, no score
];

function sortChanges(list) {
  return list.sort((x, y) =>
    SEV_ORDER[x.severity] - SEV_ORDER[y.severity]
    || CAT_ORDER.indexOf(x.category) - CAT_ORDER.indexOf(y.category)
    || (x.key < y.key ? -1 : x.key > y.key ? 1 : 0));
}

export function diffSnapshots(a, b, { volatileKeys = [] } = {}) {
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') {
    throw new TypeError('diffSnapshots needs two snapshot objects');
  }
  const volatile = new Set(volatileKeys);
  const changes = [], suppressed = [];
  let score = 0;

  for (const [, fn, weightKey] of SECTIONS) {
    const r = fn(a, b);
    suppressed.push(...r.suppressed);
    const kept = [];
    for (const c of r.changes) {
      if (volatile.has(c.key)) suppressed.push({ key: c.key, reason: 'volatile' });
      else kept.push(c);
    }
    changes.push(...kept);
    if (weightKey) {
      // Volatile changes are shown but never count: scale the category by what is left.
      const share = r.changes.length ? kept.length / r.changes.length : 1;
      score += WEIGHTS[weightKey] * clamp01(r.d * share);
    }
  }

  // Named tokens restate values. When the values of that kind already moved
  // ("H1 48px -> 72px"), "token primitive.fontSize.body added" is the same
  // change in engine terms, so it is held back.
  const valueCats = new Set(changes.filter(c => c.category !== 'tokens').map(c => c.category));
  for (let i = changes.length - 1; i >= 0; i--) {
    const c = changes[i];
    if (c.category !== 'tokens') continue;
    const cat = c.key.startsWith('tokens.primitive.fontSize.') ? 'type' : c.key.startsWith('tokens.semantic.color.') ? 'colors' : null;
    if (cat && valueCats.has(cat)) { suppressed.push({ key: c.key, reason: 'covered-by-values' }); changes.splice(i, 1); }
  }

  sortChanges(changes);
  suppressed.sort((x, y) => (x.key < y.key ? -1 : x.key > y.key ? 1 : x.reason < y.reason ? -1 : 1));
  const counts = { major: 0, minor: 0, patch: 0 };
  for (const c of changes) counts[c.severity]++;
  const severity = maxSeverity(changes.map(c => c.severity));
  return {
    score: changes.length ? Math.min(100, round1(100 * score)) : 0,
    severity,
    counts,
    changes,
    suppressed,
  };
}

export function changeKeys(diff) {
  return [...new Set((diff?.changes || []).map(c => c.key))].sort();
}

// ------------------------------------------------------------- summaries

const ROLE_LABEL = {
  primary: 'primary colour', secondary: 'secondary colour', accent: 'accent colour',
  text: 'text colour', background: 'background colour', surface: 'surface colour',
};
const NOUN = {
  'colors.palette': 'palette colour', 'spacing.value': 'spacing value', 'sizes.value': 'font size',
  'radii.value': 'radius value', 'motion.duration': 'motion duration', 'motion.easing': 'easing curve',
  tokens: 'token', shadows: 'shadow', 'font.family': 'font',
};

function groupOf(key) {
  if (key.startsWith('tokens.')) return 'tokens';
  if (key.startsWith('shadows.')) return 'shadows';
  const i = key.indexOf(':');
  return i > 0 ? key.slice(0, i) : null;
}

function fmt(v) {
  if (v == null) return 'none';
  if (typeof v === 'number') return String(v);
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

function oneLine(c) {
  const { key } = c;
  if (key.startsWith('colors.role.')) {
    const label = ROLE_LABEL[key.slice(12)] || key.slice(12);
    if (c.reassigned) {
      if (c.kind === 'added') return `${label} assigned to ${c.to}, a colour already on the page`;
      if (c.kind === 'removed') return `${label} no longer assigned (${c.from} is still on the page)`;
      return `${label} moved from ${c.from} to ${c.to}, both already on the page`;
    }
    if (c.kind === 'changed') return `${label} changed (${c.from} → ${c.to}${c.deltaE != null ? `, ΔE ${c.deltaE}` : ''})`;
    return `${label} ${c.kind} (${c.from || c.to})`;
  }
  if (key === 'font.heading' || key === 'font.body') {
    const label = key.slice(5);
    if (c.kind === 'changed') return `${label} font changed (${c.from} → ${c.to})`;
    return `${label} font ${c.kind} (${c.from || c.to})`;
  }
  const ts = key.match(/^type\.size\.(h[1-6]|body)$/);
  if (ts) return `${ts[1] === 'body' ? 'body text' : ts[1].toUpperCase()} size ${px(c.from)} → ${px(c.to)}`;
  if (key === 'spacing.base') {
    return c.kind === 'changed' ? `spacing base unit ${px(c.from)} → ${px(c.to)}` : `spacing base unit ${c.kind} (${px(c.from ?? c.to)})`;
  }
  const comp = key.match(/^components\.([a-z]+)\.radius$/i);
  if (comp) {
    const name = comp[1].replace(/s$/, '');
    return c.kind === 'changed' ? `${name} radius ${px(c.from)} → ${px(c.to)}` : `${name} radius ${c.kind} (${px(c.from ?? c.to)})`;
  }
  if (key.startsWith('components.')) {
    const name = key.slice(11).replace(/s$/, '');
    if (c.kind === 'changed') return `${name} count ${c.from} → ${c.to}`;
    return `${name} component ${c.kind === 'added' ? 'appeared' : 'vanished'}`;
  }
  if (key.startsWith('colors.palette:')) {
    return c.kind === 'changed' ? `palette colour ${c.from} → ${c.to} (ΔE ${c.deltaE})` : `palette colour ${c.kind} (${c.from || c.to})`;
  }
  if (key.startsWith('stack.')) return stackLine(c);
  if (key.startsWith('shadows.')) return `shadow ${c.kind}`;
  if (key.startsWith('tokens.')) return `token ${key.slice(7)} ${c.kind}`;
  if (key.startsWith('font.family:')) return `font ${c.from || c.to} ${c.kind}`;
  const g = groupOf(key);
  return `${NOUN[g] || g || key} ${fmt(c.from ?? c.to)} ${c.kind}`;
}

// One change as a sentence: "primary colour changed (#533afd → #0a7c5c, ΔE 32)".
export function describeChange(c) {
  return oneLine(c);
}

const cap = t => t.charAt(0).toUpperCase() + t.slice(1);

// A short noun for the thing that changed, for list rows: "Primary colour",
// "H1 size", "Button radius". Never an engine key.
export function changeLabel(c) {
  const key = String(c?.key || '');
  if (key.startsWith('colors.role.')) return cap(ROLE_LABEL[key.slice(12)] || `${key.slice(12)} colour`);
  if (key === 'font.heading') return 'Heading font';
  if (key === 'font.body') return 'Body font';
  if (key.startsWith('font.family:')) return `Font ${key.slice(12)}`;
  const ts = key.match(/^type\.size\.(h[1-6]|body)$/);
  if (ts) return ts[1] === 'body' ? 'Body text size' : `${ts[1].toUpperCase()} size`;
  if (key === 'spacing.base') return 'Spacing base unit';
  const comp = key.match(/^components\.([a-zA-Z]+)\.radius$/);
  if (comp) return `${cap(comp[1].replace(/s$/, ''))} radius`;
  if (key.startsWith('components.')) {
    const name = key.slice(11).replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().replace(/s$/, '');
    return c.kind === 'changed' ? `${cap(name)} count` : cap(name);
  }
  if (key.startsWith('stack.')) return nameOf(key.slice(6), getSignatures());
  if (key.startsWith('tokens.')) return `Token ${key.slice(7)}`;
  if (key.startsWith('shadows.')) return 'Shadow';
  const g = groupOf(key);
  if (g === 'radii.value') return 'Corner radius';
  if (g && NOUN[g]) return cap(NOUN[g]);
  return cap(key.replace(/[._:-]+/g, ' ').trim()) || 'Change';
}

const SEV_RANK = { major: 3, minor: 2, patch: 1 };

// The biggest change in words a person would use, for an alert subject or a
// compare page: "Primary colour changed (#533afd → #0a7c5c, ΔE 32), and 1 more change".
export function headlineOf(changes = []) {
  if (!changes.length) return 'Nothing meaningful changed';
  // Within a severity, a role (primary colour, body font, H1 size) leads over a palette entry.
  const LEAD = ['colors.role.primary', 'font.heading', 'font.body', 'colors.role.background', 'colors.role.text', 'type.size.h1', 'type.size.body', 'spacing.base'];
  const roleFirst = (c) => {
    if (c.reassigned) return LEAD.length + 2;
    const i = LEAD.indexOf(c.key);
    if (i >= 0) return i;
    return /^(colors\.role\.|type\.size\.)/.test(c.key) ? LEAD.length : LEAD.length + 1;
  };
  const top = [...changes].sort((x, y) => (SEV_RANK[y.severity] || 0) - (SEV_RANK[x.severity] || 0)
    || roleFirst(x) - roleFirst(y)
    || CAT_ORDER.indexOf(x.category) - CAT_ORDER.indexOf(y.category)
    || String(x.key).localeCompare(String(y.key)))[0];
  const lead = cap(describeChange(top));
  const rest = changes.length - 1;
  return rest > 0 ? `${lead}, and ${rest} more change${rest === 1 ? '' : 's'}` : lead;
}

const WHY = {
  'tweak-below-share-threshold': 'a barely visible colour shifted slightly',
  'below-share-threshold': 'too little of the page to matter',
  'covered-by-role-font': 'already reported as a heading or body font',
  'covered-by-role-size': 'already reported as a heading or body size',
  'covered-by-values': 'the same change, restated as a token',
  'single-spacing-value': 'one spacing value moved on its own (responsive layouts do this)',
  'incidental-component': 'a component seen once or twice on the page',
  'incidental-shadow': 'a shadow on a single element',
  volatile: 'this flips back and forth between checks',
};

// What the compare page, share page and API show: every change with a plain
// label and sentence, every held-back item with a plain reason, and a headline.
export function annotateDiff(diff) {
  if (!diff) return diff;
  return {
    ...diff,
    headline: headlineOf(diff.changes || []),
    changes: (diff.changes || []).map(c => ({ ...c, label: changeLabel(c), sentence: describeChange(c) })),
    suppressed: (diff.suppressed || []).map(x => ({
      ...x,
      label: changeLabel(x),
      why: WHY[x.reason] || (String(x.reason).startsWith('renamed-to:') ? 'a token was renamed, its value did not change' : String(x.reason).replace(/-/g, ' ')),
    })),
  };
}

// Human-readable lines for UIs, emails and the CLI. Several plain add/remove
// changes of one kind collapse into a count ("3 tokens removed").
export function summarizeDiff(diff) {
  const lines = [];
  const buckets = new Map();
  for (const c of diff?.changes || []) {
    const g = groupOf(c.key);
    if (g && NOUN[g] && c.kind !== 'changed' && g !== 'font.family') {
      const bk = `${g}|${c.kind}`;
      if (!buckets.has(bk)) buckets.set(bk, { g, kind: c.kind, list: [], at: lines.length });
      const bucket = buckets.get(bk);
      if (bucket.list.length === 0) lines.push(null);   // placeholder keeps severity order
      bucket.list.push(c);
      if (bucket.list.length === 1) bucket.index = lines.length - 1;
      continue;
    }
    lines.push(oneLine(c));
  }
  for (const bucket of buckets.values()) {
    const n = bucket.list.length;
    lines[bucket.index] = n === 1
      ? oneLine(bucket.list[0])
      : `${n} ${NOUN[bucket.g]}s ${bucket.kind}`;
  }
  return lines.filter(Boolean);
}
