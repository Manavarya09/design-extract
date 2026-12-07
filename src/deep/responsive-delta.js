// What changes between breakpoints. Pure functions over the measurements the
// capture step takes at each width: no browser here.
//
//   computeResponsiveDeltas(measures, { breakpoints }) -> list of deltas,
//     "h1 56→36px at 834", "nav collapses to a burger at 768", ...
//   bisectBoundary(lo, hi, isNarrow)   exact width where a layout flips
//   findChangePoints(ladder)           which metrics flip between ladder widths

export const DEVICE_ORDER = ['desktop', 'tablet', 'mobile'];

// How far apart two readings must be before they count as a change.
const PX_TOLERANCE = 1;

/** Metrics compared between widths. `get` reads the value out of a measurement. */
export const METRICS = [
  { id: 'type.h1', area: 'type', label: 'h1', unit: 'px', get: (m) => m?.type?.h1?.px },
  { id: 'type.h2', area: 'type', label: 'h2', unit: 'px', get: (m) => m?.type?.h2?.px },
  { id: 'type.h3', area: 'type', label: 'h3', unit: 'px', get: (m) => m?.type?.h3?.px },
  { id: 'type.body', area: 'type', label: 'body text', unit: 'px', get: (m) => m?.type?.body?.px },
  { id: 'type.lineHeight', area: 'type', label: 'body line height', unit: 'px', get: (m) => m?.type?.body?.lineHeight },
  { id: 'layout.columns', area: 'layout', label: 'columns', unit: '', get: (m) => m?.layout?.columns },
  { id: 'layout.container', area: 'layout', label: 'container width', unit: 'px', get: (m) => m?.layout?.containerWidth },
  { id: 'layout.gutter', area: 'layout', label: 'side gutter', unit: 'px', get: (m) => m?.layout?.gutter },
  { id: 'spacing.sectionY', area: 'spacing', label: 'section padding', unit: 'px', get: (m) => m?.spacing?.sectionPaddingY },
  { id: 'spacing.gap', area: 'spacing', label: 'grid gap', unit: 'px', get: (m) => m?.spacing?.gap },
];

const NAV_LABEL = {
  inline: 'a row of links',
  burger: 'a burger',
  minimal: 'a minimal bar',
};

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const fmt = (n) => (Number.isInteger(n) ? String(n) : String(Math.round(n * 10) / 10));

function differs(a, b, unit) {
  if (!isNum(a) || !isNum(b)) return false;
  return unit === '' ? a !== b : Math.abs(a - b) >= PX_TOLERANCE;
}

function navDelta(from, to, at, fromName, toName) {
  const a = from?.nav?.state;
  const b = to?.nav?.state;
  if (!a || !b || a === b) return null;
  let text;
  if (a === 'inline' && b === 'burger') text = `nav collapses to a burger at ${at}`;
  else if (a === 'burger' && b === 'inline') text = `nav expands to a row of links at ${at}`;
  else text = `nav changes from ${NAV_LABEL[a] || a} to ${NAV_LABEL[b] || b} at ${at}`;
  return { id: 'nav.state', area: 'nav', label: 'nav', from: a, to: b, unit: '', at, from_mode: fromName, to_mode: toName, text };
}

/**
 * @param measures  { desktop, tablet, mobile } measurements (any may be missing)
 * @param opts.widths      { desktop: 1440, tablet: 834, mobile: 390 }
 * @param opts.boundaries  exact CSS boundaries found by scanning, by metric id:
 *                         { 'nav.state': { at: 768, fluid: false }, 'type.h1': { at: 1023 } }
 * @returns {Array<{id, area, label, from, to, unit, at, mode, text, fluid?}>}
 */
export function computeResponsiveDeltas(measures = {}, { widths = { desktop: 1440, tablet: 834, mobile: 390 }, boundaries = {} } = {}) {
  const modes = DEVICE_ORDER.filter((m) => measures[m]);
  const out = [];
  for (let i = 1; i < modes.length; i++) {
    const fromName = modes[i - 1];
    const toName = modes[i];
    const from = measures[fromName];
    const to = measures[toName];
    // Where the change is reported: the exact boundary if the scan found one,
    // otherwise the width of the narrower device.
    const atFor = (id) => {
      const b = boundaries[id];
      if (!b || b.fluid) return widths[toName];
      // A metric can flip more than once; use the flip between these two widths.
      const points = (Array.isArray(b.points) ? b.points : [b]).filter((p) => isNum(p?.at));
      const hit = points.find((p) => p.at >= widths[toName] && p.at < widths[fromName]);
      return hit ? hit.at : widths[toName];
    };

    const nav = navDelta(from, to, atFor('nav.state'), fromName, toName);
    if (nav) out.push({ ...nav, mode: toName });

    for (const m of METRICS) {
      const a = m.get(from);
      const b = m.get(to);
      if (!differs(a, b, m.unit)) continue;
      const at = atFor(m.id);
      const fluid = !!boundaries[m.id]?.fluid;
      const unit = m.unit;
      const verb = m.id === 'layout.columns' ? `${fmt(a)}→${fmt(b)} ${b === 1 ? 'column' : 'columns'}` : `${fmt(a)}→${fmt(b)}${unit}`;
      const name = m.id === 'layout.columns' ? 'grid' : m.label;
      out.push({
        id: m.id, area: m.area, label: m.label, from: a, to: b, unit, at, mode: toName, from_mode: fromName,
        ...(fluid && { fluid: true }),
        text: `${name} ${verb} at ${at}${fluid ? ' (scales continuously)' : ''}`,
      });
    }

    if (isOverflow(from) !== isOverflow(to) && isOverflow(to)) {
      out.push({
        id: 'layout.overflow', area: 'layout', label: 'horizontal overflow', from: false, to: true, unit: '', at: widths[toName], mode: toName, from_mode: fromName,
        text: `page scrolls sideways at ${widths[toName]}`,
      });
    }
  }
  return out;
}

const isOverflow = (m) => !!m?.layout?.overflowX;

/** Group deltas by area for display; stable order. */
export function groupDeltas(deltas = []) {
  const order = ['type', 'layout', 'nav', 'spacing'];
  return order
    .map((area) => ({ area, items: deltas.filter((d) => d.area === area) }))
    .filter((g) => g.items.length);
}

/** Short summary line: "7 changes: 3 type, 2 layout, 1 nav, 1 spacing". */
export function summarizeDeltas(deltas = []) {
  if (!deltas.length) return 'No layout changes between the three widths.';
  const counts = {};
  for (const d of deltas) counts[d.area] = (counts[d.area] || 0) + 1;
  const parts = Object.entries(counts).map(([a, n]) => `${n} ${a}`);
  return `${deltas.length} ${deltas.length === 1 ? 'change' : 'changes'}: ${parts.join(', ')}`;
}

// ---- boundary search --------------------------------------------------

/**
 * Binary search for the width at which a layout flips.
 * Requires isNarrow(lo) === true and isNarrow(hi) === false. Returns the
 * largest width at which the narrow layout still applies, so a
 * `@media (max-width: 768px)` rule reports 768.
 * `maxEvals` bounds the work; if it runs out the best bracket is returned
 * with approximate: true.
 */
export async function bisectBoundary(lo, hi, isNarrow, { maxEvals = 12 } = {}) {
  let a = Math.floor(lo);
  let b = Math.floor(hi);
  let evals = 0;
  while (b - a > 1 && evals < maxEvals) {
    const mid = Math.floor((a + b) / 2);
    evals++;
    if (await isNarrow(mid)) a = mid; else b = mid;
  }
  return { at: a, approximate: b - a > 1, evals };
}

/**
 * From readings at a ladder of widths, find where each metric changes.
 * @param ladder  [{ width, values: { [metricId]: value } }] in any order
 * @returns {{ [metricId]: { brackets: [{lo, hi}], fluid: boolean } }}
 * A metric that changes at three or more rungs scales continuously (a clamp()
 * or vw size); it has no single boundary worth bisecting.
 */
export function findChangePoints(ladder = []) {
  const sorted = [...ladder].filter((r) => isNum(r?.width)).sort((a, b) => a.width - b.width);
  const ids = new Set();
  for (const r of sorted) for (const k of Object.keys(r.values || {})) ids.add(k);
  const out = {};
  for (const id of ids) {
    const unit = METRICS.find((m) => m.id === id)?.unit ?? '';
    const brackets = [];
    for (let i = 1; i < sorted.length; i++) {
      const a = sorted[i - 1].values?.[id];
      const b = sorted[i].values?.[id];
      const changed = (typeof a === 'string' || typeof b === 'string') ? a !== b && a !== undefined && b !== undefined : differs(a, b, unit);
      if (changed) brackets.push({ lo: sorted[i - 1].width, hi: sorted[i].width });
    }
    if (brackets.length) out[id] = { brackets, fluid: brackets.length >= 3 };
  }
  return out;
}
