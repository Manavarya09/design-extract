// Responsive tokens: breakpoints with usage counts, authoring strategy
// (mobile-first vs desktop-first), a named ladder, known-framework scale
// detection, and the non-width media features a site responds to
// (prefers-color-scheme, prefers-reduced-motion, hover, print, orientation).
//
// Dembrandt's breakpoint step only collects `(\d+)px` numbers from media
// rules; this reads min/max/range syntax in px/em/rem, counts usage, and
// infers the strategy. Pure: takes the media query strings the crawler read.

const SCALES = {
  tailwind: [640, 768, 1024, 1280, 1536],
  bootstrap: [576, 768, 992, 1200, 1400],
  material: [600, 905, 1240, 1440],
  chakra: [480, 768, 992, 1280, 1536],
  foundation: [640, 1024, 1200, 1440],
};

const NAMES = ['xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl'];

function toPx(num, unit) {
  const n = parseFloat(num);
  return unit === 'em' || unit === 'rem' ? n * 16 : n;
}

// Returns [{ px, kind }] for width conditions in one media query string.
export function parseWidthConditions(query) {
  const q = String(query || '').toLowerCase();
  const out = [];
  const U = '(px|em|rem)';
  const N = '([\\d.]+)';
  // legacy: (min-width: 768px) / (max-width: 47.9em)
  for (const m of q.matchAll(new RegExp(`\\((min|max)-width:\\s*${N}${U}\\s*\\)`, 'g'))) {
    out.push({ px: toPx(m[2], m[3]), kind: m[1] });
  }
  // range: (width >= 768px), (width < 1024px), (640px <= width <= 1024px)
  for (const m of q.matchAll(new RegExp(`\\(\\s*width\\s*(>=|>|<=|<)\\s*${N}${U}\\s*\\)`, 'g'))) {
    out.push({ px: toPx(m[2], m[3]), kind: m[1].startsWith('>') ? 'min' : 'max' });
  }
  for (const m of q.matchAll(new RegExp(`\\(\\s*${N}${U}\\s*(<=|<)\\s*width\\s*(?:(<=|<)\\s*${N}${U})?\\s*\\)`, 'g'))) {
    out.push({ px: toPx(m[1], m[2]), kind: 'min' });
    if (m[4]) out.push({ px: toPx(m[5], m[6]), kind: 'max' });
  }
  return out.filter((c) => Number.isFinite(c.px) && c.px > 0);
}

function round(px) { return Math.round(px); }

export function analyzeResponsive(mediaQueries = []) {
  const byPx = new Map();
  let minCount = 0;
  let maxCount = 0;
  const features = { colorScheme: 0, reducedMotion: 0, hover: 0, print: 0, orientation: 0, contrast: 0, pointer: 0 };

  for (const query of mediaQueries) {
    const q = String(query || '').toLowerCase();
    if (/prefers-color-scheme/.test(q)) features.colorScheme++;
    if (/prefers-reduced-motion/.test(q)) features.reducedMotion++;
    if (/\(\s*(any-)?hover/.test(q)) features.hover++;
    if (/\bprint\b/.test(q)) features.print++;
    if (/orientation/.test(q)) features.orientation++;
    if (/prefers-contrast|forced-colors/.test(q)) features.contrast++;
    if (/\(\s*(any-)?pointer/.test(q)) features.pointer++;

    for (const c of parseWidthConditions(q)) {
      // max-width: 767.98px is the "below 768" idiom (Bootstrap): normalise.
      const px = c.kind === 'max' && Math.abs(c.px - Math.round(c.px)) > 0.01 ? Math.ceil(c.px) : round(c.px);
      const key = px;
      const cur = byPx.get(key) || { px, min: 0, max: 0, count: 0 };
      cur[c.kind]++;
      cur.count++;
      byPx.set(key, cur);
      if (c.kind === 'min') minCount++; else maxCount++;
    }
  }

  // (max-width: 639px) is the other half of (min-width: 640px): one breakpoint.
  for (const b of [...byPx.values()]) {
    const twin = byPx.get(b.px + 1);
    if (b.max > 0 && b.min === 0 && twin) {
      twin.max += b.max; twin.count += b.count;
      byPx.delete(b.px);
    }
  }

  const sorted = [...byPx.values()].sort((a, b) => a.px - b.px);
  const total = minCount + maxCount;
  const strategy = total === 0 ? 'none'
    : minCount / total >= 0.65 ? 'mobile-first'
    : maxCount / total >= 0.65 ? 'desktop-first' : 'mixed';

  // Known scale: how many of the site's breakpoints land on a framework's scale.
  let scale = null;
  for (const [name, values] of Object.entries(SCALES)) {
    const hits = values.filter((v) => sorted.some((b) => Math.abs(b.px - v) <= 1 || Math.abs(b.px - (v - 0.02)) <= 1)).length;
    const share = hits / values.length;
    if (hits >= 3 && (!scale || share > scale.share)) scale = { name, hits, share: Math.round(share * 100) / 100 };
  }

  // Ladder: the breakpoints that carry the layout, by usage, named in order.
  const significant = sorted.filter((b) => b.count >= 2 || sorted.length <= 6).slice(0, NAMES.length);
  const ladder = significant.map((b, i) => ({
    name: NAMES[Math.min(i + (significant.length > 5 ? 0 : 1), NAMES.length - 1)],
    px: b.px,
    count: b.count,
    kind: b.min >= b.max ? 'min' : 'max',
  }));

  return {
    strategy,
    breakpoints: sorted.map((b) => ({ px: b.px, count: b.count, kind: b.min >= b.max ? 'min' : 'max' })),
    ladder,
    scale,
    features,
    mobileMax: sorted.find((b) => b.px >= 480 && b.px <= 820)?.px ?? null,
    desktopMin: [...sorted].reverse().find((b) => b.px >= 900 && b.px <= 1400)?.px ?? null,
  };
}
