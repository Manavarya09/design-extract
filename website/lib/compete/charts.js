// Geometry for the small inline SVG charts. No chart library: the page draws
// the paths this returns. Pure, so it is tested without a browser.

const round = (n) => Math.round(n * 10) / 10;

// A y domain that is never flat. `fixed` ([min, max]) wins, as for 0 to 100 scores.
export function domainOf(values, fixed = null) {
  if (fixed) return fixed;
  const v = values.filter((x) => typeof x === 'number' && Number.isFinite(x));
  if (!v.length) return [0, 1];
  let min = Math.min(...v), max = Math.max(...v);
  if (min === max) { min -= 1; max += 1; }
  const pad = (max - min) * 0.1;
  return [Math.max(0, min - pad), max + pad];
}

/**
 * One line. Gaps (null) break the line instead of drawing through them.
 * values: (number | null)[] evenly spaced across the width.
 * -> { d, dots: [{ x, y, i, v }], last }
 */
export function linePath(values, { w = 320, h = 120, pad = 6, domain } = {}) {
  const [lo, hi] = domain || domainOf(values);
  const n = values.length;
  const x = (i) => (n <= 1 ? w / 2 : pad + (i * (w - pad * 2)) / (n - 1));
  const y = (v) => h - pad - ((v - lo) / (hi - lo || 1)) * (h - pad * 2);
  const dots = [];
  let d = '';
  let pen = false;
  values.forEach((v, i) => {
    if (typeof v !== 'number' || !Number.isFinite(v)) { pen = false; return; }
    const px = round(x(i)), py = round(Math.max(pad, Math.min(h - pad, y(v))));
    d += `${pen ? 'L' : 'M'}${px} ${py}`;
    pen = true;
    dots.push({ x: px, y: py, i, v });
  });
  return { d, dots, last: dots[dots.length - 1] || null };
}

/**
 * Several lines on one shared scale.
 * series: [{ id, values }] -> { lines: [{ id, d, dots, last }], ticks: [{ y, v }], domain }
 */
export function multiLine(series, { w = 560, h = 180, pad = 8, domain: fixed = null } = {}) {
  const domain = domainOf(series.flatMap((s) => s.values), fixed);
  const lines = series.map((s) => ({ id: s.id, ...linePath(s.values, { w, h, pad, domain }) }));
  const [lo, hi] = domain;
  const y = (v) => h - pad - ((v - lo) / (hi - lo || 1)) * (h - pad * 2);
  const ticks = [lo, (lo + hi) / 2, hi].map((v) => ({ v: Math.round(v), y: round(y(v)) }));
  return { lines, ticks, domain };
}

// "62" for 62, "1.5" for 1.5, "" for null.
export function formatValue(v, digits = 1) {
  if (typeof v !== 'number' || !Number.isFinite(v)) return '';
  return Number.isInteger(v) ? String(v) : v.toFixed(digits);
}

// A plain sentence for a screen reader: what the line did.
export function describeSeries(name, values, unit = '') {
  const v = values.filter((x) => typeof x === 'number');
  if (!v.length) return `${name}: no data yet.`;
  const first = v[0], last = v[v.length - 1];
  const delta = last - first;
  const trend = v.length < 2 ? 'one reading' : delta === 0 ? 'unchanged' : `${delta > 0 ? 'up' : 'down'} ${formatValue(Math.abs(delta))}${unit}`;
  return `${name}: ${formatValue(last)}${unit} now, ${trend} over ${v.length} ${v.length === 1 ? 'week' : 'weeks'} of data.`;
}
