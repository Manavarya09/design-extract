// STUB: replaced by stream B. Minimal stand-in for the snapshot and diff
// engine so the Vault runs and its tests pass before stream B merges. It
// follows the frozen signatures in the plan (sections 6.1 to 6.3 and 9) but
// not the full noise rules. Delete this file at merge.

export const ENGINE_VERSION = 'stub-0';

const hexOf = (v) => {
  const h = typeof v === 'string' ? v : v?.hex;
  return typeof h === 'string' && /^#[0-9a-f]{6}$/i.test(h) ? h.toLowerCase() : null;
};
const nameOf = (v) => String((typeof v === 'string' ? v : v?.name) || '').toLowerCase().replace(/["']/g, '').replace(/\s+(variable|vf)$/, '').trim();
const px = (v) => {
  const n = typeof v === 'number' ? v : parseFloat(typeof v === 'object' ? v?.value : v);
  return Number.isFinite(n) ? Math.round(n * 2) / 2 : null;
};
const nums = (list, max = 128) => [...new Set((list || []).map(px).filter((n) => n != null && n > 0 && n <= max))].sort((a, b) => a - b);

export function toSnapshot(design, { url, viewport } = {}) {
  const c = design?.colors || {};
  const fams = (design?.typography?.families || []).map((f) => nameOf(f)).filter(Boolean);
  const heading = (design?.typography?.families || []).find((f) => f?.usage === 'headings' || f?.usage === 'all');
  const body = (design?.typography?.families || []).find((f) => f?.usage === 'body' || f?.usage === 'all');
  const colors = (c.all || []).map((x) => ({ hex: hexOf(x), share: Number(x.areaShare) || 0, count: Number(x.count) || 0 }))
    .filter((x) => x.hex && (x.share >= 0.001 || x.count >= 3));
  const dtcg = {};
  colors.slice(0, 12).forEach((x, i) => { dtcg[`color.palette.${i}`] = { type: 'color', value: x.hex }; });
  return {
    v: 1,
    url,
    finalUrl: design?.meta?.finalUrl || design?.meta?.url || url,
    capturedAt: new Date().toISOString(),
    engine: ENGINE_VERSION,
    viewport: viewport || { w: 1440, h: 900 },
    roles: {
      primary: hexOf(c.primary), secondary: hexOf(c.secondary), accent: hexOf(c.accent),
      text: hexOf(c.text?.[0]), background: hexOf(c.backgrounds?.[0]), surface: hexOf(c.backgrounds?.[1]),
      fontHeading: heading ? nameOf(heading) : fams[0] || null,
      fontBody: body ? nameOf(body) : fams[0] || null,
    },
    colors,
    fonts: (design?.typography?.families || []).map((f) => ({ family: nameOf(f), share: Number(f?.count) || 0 })).filter((f) => f.family),
    sizes: nums((design?.typography?.scale || []).map((s) => s.size), 400),
    spacing: { base: design?.spacing?.base ?? null, scale: nums(design?.spacing?.scale) },
    radii: nums((design?.borders?.radii || []).map((r) => r?.value ?? r)),
    shadows: (design?.shadows?.values || []).map((s) => ({ raw: s?.raw ?? String(s) })).slice(0, 12),
    motion: { durations: nums(design?.motion?.durations, 5000), easings: (design?.motion?.easings || []).map((e) => String(e?.value ?? e)).slice(0, 8) },
    components: Object.fromEntries(Object.entries(design?.components || {}).map(([k, v]) => [k, Array.isArray(v) ? v.length : Number(v?.count) || 1])),
    scores: { overall: design?.score?.overall ?? null, a11y: design?.accessibility?.score ?? null },
    tokens: dtcg,
  };
}

// ── colour distance in OKLab, x100 ──────────────────────────────────────────
function oklab(hex) {
  const lin = (i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const [r, g, b] = [lin(1), lin(3), lin(5)];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
export function deltaE(a, b) {
  const [x, y] = [oklab(a), oklab(b)];
  return 100 * Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
}

const ROLES = ['primary', 'secondary', 'accent', 'text', 'background'];

export function diffSnapshots(a, b, { volatileKeys = [] } = {}) {
  const changes = [];
  const suppressed = [];
  const push = (ch) => (volatileKeys.includes(ch.key) ? suppressed.push({ key: ch.key, reason: 'volatile' }) : changes.push(ch));

  for (const r of ROLES) {
    const [x, y] = [a.roles?.[r], b.roles?.[r]];
    if (x === y) continue;
    if (x && y) {
      const d = deltaE(x, y);
      if (d >= 1) push({ key: `colors.role.${r}`, category: 'colors', kind: 'changed', severity: 'major', from: x, to: y, deltaE: +d.toFixed(1) });
    } else push({ key: `colors.role.${r}`, category: 'colors', kind: x ? 'removed' : 'added', severity: 'major', from: x || null, to: y || null });
  }
  for (const r of ['fontHeading', 'fontBody']) {
    if (a.roles?.[r] !== b.roles?.[r]) push({ key: `font.${r === 'fontHeading' ? 'heading' : 'body'}`, category: 'type', kind: 'changed', severity: 'major', from: a.roles?.[r] || null, to: b.roles?.[r] || null });
  }

  // Palette: greedy one-to-one match under dE 10.
  const A = (a.colors || []).filter((c) => c.share >= 0.005 || c.count >= 5);
  const B = (b.colors || []).filter((c) => c.share >= 0.005 || c.count >= 5);
  const pairs = [];
  A.forEach((x, i) => B.forEach((y, j) => { const d = deltaE(x.hex, y.hex); if (d < 10) pairs.push([d, i, j]); }));
  pairs.sort((p, q) => p[0] - q[0]);
  const usedA = new Set(); const usedB = new Set();
  for (const [d, i, j] of pairs) {
    if (usedA.has(i) || usedB.has(j)) continue;
    usedA.add(i); usedB.add(j);
    if (d >= 3) push({ key: `colors.palette.${A[i].hex}`, category: 'colors', kind: 'changed', severity: 'minor', from: A[i].hex, to: B[j].hex, deltaE: +d.toFixed(1) });
  }
  A.forEach((x, i) => { if (!usedA.has(i)) push({ key: `colors.palette.${x.hex}`, category: 'colors', kind: 'removed', severity: 'minor', from: x.hex, to: null }); });
  B.forEach((y, j) => { if (!usedB.has(j)) push({ key: `colors.palette.${y.hex}`, category: 'colors', kind: 'added', severity: 'minor', from: null, to: y.hex }); });

  const listDiff = (cat, key, xs = [], ys = [], sev, tol = (v) => Math.max(1, v * 0.03)) => {
    const rest = [...ys];
    const gone = [];
    for (const v of xs) {
      const k = rest.findIndex((w) => Math.abs(w - v) <= tol(v));
      if (k >= 0) rest.splice(k, 1); else gone.push(v);
    }
    gone.forEach((v) => push({ key: `${key}.${v}`, category: cat, kind: 'removed', severity: sev, from: v, to: null }));
    rest.forEach((v) => push({ key: `${key}.${v}`, category: cat, kind: 'added', severity: sev, from: null, to: v }));
  };
  if (a.spacing?.base !== b.spacing?.base && a.spacing?.base != null && b.spacing?.base != null) {
    push({ key: 'spacing.base', category: 'spacing', kind: 'changed', severity: 'major', from: a.spacing.base, to: b.spacing.base });
  }
  listDiff('spacing', 'spacing.scale', a.spacing?.scale, b.spacing?.scale, 'patch');
  listDiff('type', 'type.size', a.sizes, b.sizes, 'patch');
  listDiff('shape', 'radii', a.radii, b.radii, 'minor');
  const sh = (s) => (s || []).map((x) => x.raw);
  const [sa, sb] = [sh(a.shadows), sh(b.shadows)];
  sa.filter((x) => !sb.includes(x)).forEach((x) => push({ key: `shadows.${x}`, category: 'shape', kind: 'removed', severity: 'minor', from: x, to: null }));
  sb.filter((x) => !sa.includes(x)).forEach((x) => push({ key: `shadows.${x}`, category: 'shape', kind: 'added', severity: 'minor', from: null, to: x }));
  listDiff('motion', 'motion.duration', a.motion?.durations, b.motion?.durations, 'patch', (v) => Math.max(20, v * 0.1));
  for (const k of new Set([...Object.keys(a.components || {}), ...Object.keys(b.components || {})])) {
    const [x, y] = [a.components?.[k] || 0, b.components?.[k] || 0];
    if (!x !== !y) push({ key: `components.${k}`, category: 'components', kind: x ? 'removed' : 'added', severity: 'major', from: x || null, to: y || null });
    else if (Math.abs(x - y) > Math.max(1, x * 0.1)) push({ key: `components.${k}`, category: 'components', kind: 'changed', severity: 'patch', from: x, to: y });
  }

  const weight = { major: 1, minor: 0.4, patch: 0.1 };
  const score = Math.min(100, Math.round(changes.reduce((s, c) => s + 12 * weight[c.severity], 0)));
  const rank = { none: 0, patch: 1, minor: 2, major: 3 };
  const severity = changes.reduce((s, c) => (rank[c.severity] > rank[s] ? c.severity : s), 'none');
  return { score, severity, changes, suppressed };
}

export function changeKeys(diff) {
  return (diff?.changes || []).map((c) => c.key).sort();
}
