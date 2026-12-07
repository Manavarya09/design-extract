// Logo clear space and minimum size: the maths, with no images or browser.
//
// Clear space is expressed in "x", a unit taken from the logo's own height or
// width so it scales with the logo. Brand guides usually define x from a letter
// or the mark; we only have the outline, so x is a share of the shorter side:
//
//   wordmark (aspect >= 2.2)         x = 1/2 of the height
//   horizontal lockup (1.2 to 2.2)   x = 1/3 of the height
//   compact or stacked (< 1.2)       x = 1/4 of the shorter side
//
// The margins the live page actually leaves around the logo are measured too
// (the nearest content in each direction), so the sheet can say whether the
// site itself keeps to the rule.

export function logoKind(width, height) {
  const aspect = width / height;
  if (aspect >= 2.2) return 'wordmark';
  if (aspect >= 1.2) return 'lockup';
  return 'compact';
}

const KIND_SHARE = { wordmark: 0.5, lockup: 1 / 3, compact: 0.25 };
const KIND_RULE = {
  wordmark: 'x = half the logo height',
  lockup: 'x = a third of the logo height',
  compact: 'x = a quarter of the shorter side',
};

const round1 = (n) => Math.round(n * 10) / 10;

/**
 * The clear space for a logo of `width` x `height` (any unit, normally px).
 * Returns { kind, aspect, unit, rule, margin: {top,right,bottom,left}, padded: {width,height} }.
 */
export function computeClearSpace({ width, height }) {
  if (!(width > 0) || !(height > 0)) throw new RangeError('width and height must be positive');
  const kind = logoKind(width, height);
  const base = kind === 'compact' ? Math.min(width, height) : height;
  const unit = round1(base * KIND_SHARE[kind]);
  return {
    kind,
    aspect: round1(width / height),
    unit,
    rule: KIND_RULE[kind],
    margin: { top: unit, right: unit, bottom: unit, left: unit },
    padded: { width: round1(width + 2 * unit), height: round1(height + 2 * unit) },
  };
}

const overlap = (a0, a1, b0, b1) => Math.min(a1, b1) - Math.max(a0, b0) > 0;

/**
 * The room a page leaves around a logo. `rect` is the logo's box ({x,y,w,h}) and
 * `neighbours` the boxes of the content near it. For each side it is the gap to
 * the nearest neighbour that sits beside it, capped at `cap` (a side with
 * nothing in range reports the cap and is marked open).
 */
export function observedClearSpace(rect, neighbours = [], { cap = 160 } = {}) {
  const sides = { top: cap, right: cap, bottom: cap, left: cap };
  const open = { top: true, right: true, bottom: true, left: true };
  const x1 = rect.x + rect.w;
  const y1 = rect.y + rect.h;
  for (const n of neighbours) {
    const nx1 = n.x + n.w;
    const ny1 = n.y + n.h;
    const alongX = overlap(rect.x, x1, n.x, nx1);
    const alongY = overlap(rect.y, y1, n.y, ny1);
    if (alongX && alongY) continue; // overlapping the logo itself, not beside it
    if (alongY && n.x >= x1) { const g = n.x - x1; if (g < sides.right) { sides.right = g; open.right = false; } }
    if (alongY && nx1 <= rect.x) { const g = rect.x - nx1; if (g < sides.left) { sides.left = g; open.left = false; } }
    if (alongX && n.y >= y1) { const g = n.y - y1; if (g < sides.bottom) { sides.bottom = g; open.bottom = false; } }
    if (alongX && ny1 <= rect.y) { const g = rect.y - ny1; if (g < sides.top) { sides.top = g; open.top = false; } }
  }
  const out = {};
  for (const k of Object.keys(sides)) out[k] = round1(Math.min(cap, Math.max(0, sides[k])));
  const closed = Object.keys(sides).filter((k) => !open[k]).map((k) => out[k]);
  return { ...out, min: closed.length ? Math.min(...closed) : null, open };
}

/**
 * Compare what the page gives with what the rule asks for.
 * Returns { observed, honoured, ratio } where ratio is the tightest side in x
 * (1 = exactly the rule), and honoured is null when no side had a neighbour.
 */
export function judgeObserved(clear, observed) {
  if (!observed || observed.min === null) return { observed: observed || null, honoured: null, ratio: null };
  const ratio = round1(observed.min / clear.unit);
  return { observed, honoured: observed.min + 0.5 >= clear.unit, ratio };
}

/**
 * Smallest width at which a logo still reads, from how much of its shape survives
 * being drawn small: `survival` is [{ width, iou }] for increasing widths, iou
 * being 0..1 overlap of the small render with the full-size one. The answer is
 * the smallest width where it and every larger width pass `threshold`; nothing
 * passing means the largest tested width. With no measurements it falls back
 * to a share of the native size.
 * Returns { width, height, basis: 'measured' | 'site' | 'estimated' }.
 */
export function minimumSize({ width, height, survival = [], threshold = 0.85 }) {
  const aspect = width / height;
  const curve = [...survival].filter((p) => p && p.width > 0).sort((a, b) => a.width - b.width);
  if (!curve.length) {
    const w = Math.min(width, Math.max(24, Math.round(width * 0.25)));
    return { width: w, height: Math.max(1, Math.round(w / aspect)), basis: 'estimated' };
  }
  let w = curve[curve.length - 1].width;
  for (let i = curve.length - 1; i >= 0; i--) {
    if (curve[i].iou >= threshold) w = curve[i].width;
    else break;
  }
  // The site itself shows the logo at `width`; a rule asking for more than the
  // brand's own use (a thin 212px wordmark measured at 256) is not a rule
  // anyone can follow, so the size it is used at is the minimum.
  if (width >= 12 && w > width) {
    const used = Math.round(width);
    return { width: used, height: Math.max(1, Math.round(used / aspect)), basis: 'site' };
  }
  return { width: Math.round(w), height: Math.max(1, Math.round(w / aspect)), basis: 'measured' };
}
