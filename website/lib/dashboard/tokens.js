// Token Explorer logic: turn a snapshot's data into one flat list of tokens,
// filter and search it, and write it out as CSS variables, a Tailwind v4
// @theme block or DTCG JSON. Pure functions, no React and no network.

export const TOKEN_CATEGORIES = [
  { id: 'color', label: 'Colour' },
  { id: 'type', label: 'Type' },
  { id: 'spacing', label: 'Spacing' },
  { id: 'radius', label: 'Radii' },
  { id: 'shadow', label: 'Shadows' },
  { id: 'motion', label: 'Motion' },
];

const HEX = /^#[0-9a-f]{6}$/i;
const ROLE_ORDER = ['primary', 'secondary', 'accent', 'text', 'background', 'surface'];

export const slug = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'x';

const num = (n) => (Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100));
const pct = (share) => (typeof share === 'number' && share > 0 ? `${Math.round(share * 1000) / 10}% of the page` : '');

function shadowCss(shadow) {
  return (shadow?.layers || []).map((l) => {
    const color = typeof l.a === 'number' && HEX.test(l.color || '') ? rgba(l.color, l.a) : (l.color || '#000000');
    return `${l.inset ? 'inset ' : ''}${num(l.x || 0)}px ${num(l.y || 0)}px ${num(l.blur || 0)}px ${num(l.spread || 0)}px ${color}`;
  }).join(', ');
}

function rgba(hex, a) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgba(${r}, ${g}, ${b}, ${num(a)})`;
}

// [{ id, category, name, value, detail, css, hex? }] in a stable order.
// `css` is the custom property name used by the exporters, without a value.
export function tokenRows(data) {
  const rows = [];
  if (!data || typeof data !== 'object') return rows;

  // Colour: palette by share, with the role names attached; roles that are
  // not in the palette come after.
  const roles = new Map();
  for (const r of ROLE_ORDER) {
    const hex = data.roles?.[r];
    if (HEX.test(hex || '')) roles.set(hex.toLowerCase(), [...(roles.get(hex.toLowerCase()) || []), r]);
  }
  const paletteBy = new Map();
  for (const c of data.colors || []) if (HEX.test(c?.hex || '')) paletteBy.set(c.hex.toLowerCase(), c);
  const done = new Set();
  const push = (hex, css, name) => {
    const c = paletteBy.get(hex);
    const detail = [roles.has(hex) ? 'role' : '', pct(c?.share), c?.count ? `${c.count} uses` : ''].filter(Boolean).join(', ');
    rows.push({ id: `color:${hex}`, category: 'color', name, value: hex, detail, hex, css });
    done.add(hex);
  };
  // Roles first, in a fixed order, then the rest of the palette by share.
  for (const r of ROLE_ORDER) {
    const hex = HEX.test(data.roles?.[r] || '') ? data.roles[r].toLowerCase() : null;
    if (!hex) continue;
    if (done.has(hex)) {
      const row = rows.find((x) => x.value === hex);
      row.name += ` / ${r}`;
    } else push(hex, `color-${r}`, r);
  }
  let n = 0;
  for (const hex of paletteBy.keys()) {
    if (done.has(hex)) continue;
    n += 1;
    push(hex, `color-${n}`, `color ${n}`);
  }

  // Type
  const heading = data.roles?.fontHeading;
  const body = data.roles?.fontBody;
  for (const f of data.fonts || []) {
    if (!f?.family) continue;
    const role = f.family === heading && f.family === body ? 'heading and body' : f.family === heading ? 'heading' : f.family === body ? 'body' : '';
    const key = f.family === heading ? 'heading' : f.family === body ? 'body' : slug(f.family);
    rows.push({
      id: `type:${f.family}`, category: 'type', name: `font ${role || f.family}`.trim(), value: f.family,
      detail: [role, f.share ? `${Math.round(f.share * 100)}% of text` : ''].filter(Boolean).join(', '),
      css: `font-${key}`,
    });
  }
  for (const s of data.sizes || []) {
    rows.push({ id: `type:size:${s}`, category: 'type', name: `size ${num(s)}`, value: `${num(s)}px`, detail: 'font size', css: `text-${num(s).replace('.', '_')}` });
  }

  // Spacing
  if (data.spacing?.base) {
    rows.push({ id: 'spacing:base', category: 'spacing', name: 'base unit', value: `${num(data.spacing.base)}px`, detail: 'spacing base', css: 'spacing-base' });
  }
  for (const s of data.spacing?.scale || []) {
    rows.push({ id: `spacing:${s}`, category: 'spacing', name: `space ${num(s)}`, value: `${num(s)}px`, detail: '', css: `spacing-${num(s).replace('.', '_')}` });
  }

  // Radii and shadows
  for (const r of data.radii || []) {
    rows.push({ id: `radius:${r}`, category: 'radius', name: `radius ${num(r)}`, value: `${num(r)}px`, detail: '', css: `radius-${num(r).replace('.', '_')}` });
  }
  (data.shadows || []).forEach((s, i) => {
    const value = shadowCss(s);
    if (!value) return;
    rows.push({
      id: `shadow:${i}`, category: 'shadow', name: `shadow ${i + 1}`, value,
      detail: (s.layers || []).length > 1 ? `${s.layers.length} layers` : (s.layers?.[0]?.inset ? 'inset' : ''),
      css: `shadow-${i + 1}`, layers: s.layers,
    });
  });

  // Motion
  for (const d of data.motion?.durations || []) {
    rows.push({ id: `motion:d:${d}`, category: 'motion', name: `duration ${d}`, value: `${d}ms`, detail: 'duration', css: `duration-${d}` });
  }
  (data.motion?.easings || []).forEach((e, i) => {
    rows.push({ id: `motion:e:${i}`, category: 'motion', name: `easing ${i + 1}`, value: e, detail: 'easing', css: `ease-${i + 1}` });
  });
  return rows;
}

export function countByCategory(rows) {
  const out = Object.fromEntries(TOKEN_CATEGORIES.map((c) => [c.id, 0]));
  for (const r of rows) out[r.category] = (out[r.category] || 0) + 1;
  return out;
}

// Every word in the query has to appear in the row's name, value, detail or
// category. "#533" finds colours that start with it; "inter bold" needs both.
export function filterRows(rows, { q = '', category = 'all' } = {}) {
  const words = String(q).toLowerCase().split(/\s+/).filter(Boolean);
  return rows.filter((r) => {
    if (category !== 'all' && r.category !== category) return false;
    if (!words.length) return true;
    const hay = `${r.name} ${r.value} ${r.detail} ${r.category}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

// ---- exporters -------------------------------------------------------------

function decl(rows, prefix = '') {
  return rows.map((r) => {
    const value = r.category === 'type' && r.css.startsWith('font-') ? fontStack(r.value) : r.value;
    return `  --${prefix}${r.css}: ${value};`;
  });
}

const fontStack = (family) => `"${family}", system-ui, sans-serif`;

// Keep the css names unique within the exported rows.
function uniqueCss(rows) {
  const used = new Map();
  return rows.map((r) => {
    const k = used.get(r.css) || 0;
    used.set(r.css, k + 1);
    return k ? { ...r, css: `${r.css}-${k + 1}` } : r;
  });
}

export function toCss(rows) {
  const r = uniqueCss(rows);
  if (!r.length) return ':root {\n}\n';
  return `:root {\n${decl(r).join('\n')}\n}\n`;
}

// Tailwind v4 CSS-first theme. Theme keys follow Tailwind's namespaces
// (--color-*, --font-*, --text-*, --spacing-*, --radius-*, --shadow-*, --ease-*).
export function toTailwind(rows) {
  const r = uniqueCss(rows);
  if (!r.length) return '@theme {\n}\n';
  return `@theme {\n${decl(r).join('\n')}\n}\n`;
}

function bezier(v) {
  const m = String(v).match(/^cubic-bezier\(\s*([\d.-]+)\s*,\s*([\d.-]+)\s*,\s*([\d.-]+)\s*,\s*([\d.-]+)\s*\)$/);
  return m ? m.slice(1, 5).map(Number) : null;
}

// W3C design tokens (DTCG) JSON, as an object.
export function toDtcg(rows) {
  const out = {};
  const put = (group, name, token) => {
    out[group] ||= {};
    let key = name;
    for (let i = 2; out[group][key]; i += 1) key = `${name}-${i}`;
    out[group][key] = token;
  };
  for (const r of rows) {
    const name = r.css.replace(/^(color|font|text|spacing|radius|shadow|duration|ease)-/, '');
    if (r.category === 'color') put('color', name, { $value: r.value, $type: 'color' });
    else if (r.category === 'type' && r.css.startsWith('font-')) put('fontFamily', name, { $value: r.value, $type: 'fontFamily' });
    else if (r.category === 'type') put('fontSize', name, { $value: r.value, $type: 'dimension' });
    else if (r.category === 'spacing') put('spacing', name, { $value: r.value, $type: 'dimension' });
    else if (r.category === 'radius') put('radius', name, { $value: r.value, $type: 'dimension' });
    else if (r.category === 'shadow') {
      const layers = (r.layers || []).map((l) => ({
        color: typeof l.a === 'number' ? rgba(l.color, l.a) : l.color,
        offsetX: `${num(l.x || 0)}px`, offsetY: `${num(l.y || 0)}px`, blur: `${num(l.blur || 0)}px`, spread: `${num(l.spread || 0)}px`,
        ...(l.inset ? { inset: true } : {}),
      }));
      put('shadow', name, { $value: layers.length === 1 ? layers[0] : layers, $type: 'shadow' });
    } else if (r.category === 'motion' && r.css.startsWith('duration-')) put('duration', name, { $value: r.value, $type: 'duration' });
    else if (r.category === 'motion') {
      const b = bezier(r.value);
      put('easing', name, b ? { $value: b, $type: 'cubicBezier' } : { $value: r.value });
    }
  }
  return out;
}

export const EXPORT_FORMATS = [
  { id: 'css', label: 'CSS variables', ext: 'css', make: (rows) => toCss(rows) },
  { id: 'tailwind', label: 'Tailwind v4', ext: 'css', make: (rows) => toTailwind(rows) },
  { id: 'dtcg', label: 'DTCG JSON', ext: 'json', make: (rows) => `${JSON.stringify(toDtcg(rows), null, 2)}\n` },
];
