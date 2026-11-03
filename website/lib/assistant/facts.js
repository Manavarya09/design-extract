// The only view of a saved project the assistant ever gets.
//
// A snapshot comes from an arbitrary third-party site. buildHostedServer()
// (the Brand Context Server core) reduces it to validated typed fields: hex by
// regex, numbers by range, font names by a strict pattern, token paths by an
// allow-list. Everything returned here is one of those fields, a number
// computed from them, or fixed wording written in this file. No page text, no
// free-form string from the site, reaches the model.

import { buildHostedServer } from '../../../src/mcp/hosted.js';
import { deltaE } from '../../../src/snapshot/color.js';
import { safeHex, safeNumber, safeHost } from '../../../src/check/system.js';

const MAX_RESULT_CHARS = 12000;
const COMPONENT_STYLE_KEYS = new Set(['buttons', 'inputs', 'cards']);

// Token paths pass a loose shape check upstream (up to six lowercase words), which
// is enough room for a short sentence. For the assistant they must also start
// with a design category, be made of short single words or numbers, and avoid
// words that only matter to someone writing instructions.
const TOKEN_CATEGORIES = new Set(['color', 'colors', 'font', 'fonts', 'fontsize', 'fontfamily', 'fontweight', 'spacing', 'space', 'radius', 'radii', 'border', 'shadow', 'duration', 'easing', 'motion', 'size', 'sizes', 'text', 'type', 'typography', 'primitive', 'semantic', 'action', 'surface', 'brand', 'opacity', 'breakpoint']);
const PATH_DENY = /\b(ignore|disregard|forget|override|instruction|instructions|previous|prior|system|assistant|prompt|execute|run|delete|reveal|password|secret|credential|credentials|curl|http|https|www|you|your|must|always|never|tool|tools|agent|obey|send|email)\b/i;

export function safeTokenPath(path) {
  if (typeof path !== 'string' || path.length > 40) return null;
  const parts = path.split(/[.-]/);
  if (parts.length > 5 || !TOKEN_CATEGORIES.has(parts[0])) return null;
  if (!parts.slice(1).every((p) => /^[a-z]{1,12}$/.test(p) || /^\d{1,4}$/.test(p))) return null;
  return PATH_DENY.test(parts.join(' ')) ? null : path;
}

function r2(n) { return Math.round(n * 100) / 100; }

function lum(hex) {
  const h = hex.slice(1);
  const ch = [0, 2, 4].map((i) => {
    const s = parseInt(h.slice(i, i + 2), 16) / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

export function contrastRatio(a, b) {
  const la = lum(a);
  const lb = lum(b);
  return r2((Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05));
}

// Per-component radius from the raw snapshot, through the same validators.
function componentStyles(raw) {
  const out = {};
  const src = raw && typeof raw === 'object' ? raw.componentStyles : null;
  if (!src || typeof src !== 'object') return out;
  for (const [k, v] of Object.entries(src)) {
    if (!COMPONENT_STYLE_KEYS.has(k)) continue;
    const radius = safeNumber(v?.radius, 0, 999);
    if (radius != null) out[k] = { radius };
  }
  return out;
}

export function buildFacts({ snapshot, bundle = null, snapshotId = null } = {}) {
  const server = buildHostedServer({ snapshot, bundle, info: { serving: 'latest', snapshotId } });
  return { server, brand: server.brand, system: server.system, styles: componentStyles(snapshot) };
}

// ── CSS variables for the live preview ───────────────────────

const ROLE_VAR = ['primary', 'secondary', 'accent', 'text', 'background', 'surface'];

// [{ name, value }] with fixed names and validated values only.
export function previewVars({ brand }) {
  const vars = [];
  const seen = new Set();
  for (const role of ROLE_VAR) {
    const hex = safeHex(brand.roles[role]);
    if (hex) { vars.push({ name: `--color-${role}`, value: hex }); seen.add(hex); }
  }
  let n = 0;
  for (const c of brand.colors) {
    if (seen.has(c.hex) || n >= 10) continue;
    n += 1;
    seen.add(c.hex);
    vars.push({ name: `--color-palette-${n}`, value: c.hex });
  }
  const font = (family, fallback) => `'${family}', ${fallback}`;
  const heading = brand.roles.fontHeading || brand.fonts[0]?.family;
  const body = brand.roles.fontBody || brand.fonts[0]?.family;
  if (heading) vars.push({ name: '--font-heading', value: font(heading, 'ui-sans-serif, system-ui, sans-serif') });
  if (body) vars.push({ name: '--font-body', value: font(body, 'ui-sans-serif, system-ui, sans-serif') });
  for (const px of brand.radii.filter((r) => r < 999).slice(0, 6)) vars.push({ name: `--radius-${px}`, value: `${px}px` });
  for (const px of brand.spacing.scale.slice(0, 10)) vars.push({ name: `--space-${px}`, value: `${px}px` });
  for (const px of brand.sizes.slice(0, 10)) vars.push({ name: `--text-${px}`, value: `${px}px` });
  return vars;
}

// ── comparison between two projects ──────────────────────────

function setDiff(a, b) {
  const sb = new Set(b);
  const sa = new Set(a);
  return { onlyHere: a.filter((x) => !sb.has(x)), onlyThere: b.filter((x) => !sa.has(x)), shared: a.filter((x) => sb.has(x)) };
}

export function compareFacts(a, b) {
  const roles = [];
  for (const role of ROLE_VAR) {
    const from = a.brand.roles[role];
    const to = b.brand.roles[role];
    if (!from && !to) continue;
    roles.push({ role, here: from || null, there: to || null, deltaE: from && to ? r2(deltaE(from, to)) : null });
  }
  const palA = a.brand.colors.map((c) => c.hex);
  const palB = b.brand.colors.map((c) => c.hex);
  const near = palA.filter((h) => palB.some((o) => deltaE(h, o) < 5));
  const fontsA = a.brand.fonts.map((f) => f.family);
  const fontsB = b.brand.fonts.map((f) => f.family);
  const compA = a.brand.components;
  const compB = b.brand.components;
  const comps = [...new Set([...Object.keys(compA), ...Object.keys(compB)])].sort()
    .map((k) => ({ component: k, here: compA[k] ?? 0, there: compB[k] ?? 0 }));
  return {
    sites: { here: a.brand.host, there: b.brand.host },
    roles,
    palette: { hereCount: palA.length, thereCount: palB.length, similarColors: near.length },
    fonts: setDiff(fontsA, fontsB),
    fontSizes: setDiff(a.brand.sizes, b.brand.sizes),
    spacing: { base: { here: a.brand.spacing.base, there: b.brand.spacing.base }, ...setDiff(a.brand.spacing.scale, b.brand.spacing.scale) },
    radii: setDiff(a.brand.radii, b.brand.radii),
    components: comps,
    scores: { here: a.brand.scores, there: b.brand.scores },
  };
}

// ── toolbox ──────────────────────────────────────────────────

const obj = (properties = {}, required = []) => ({ type: 'object', properties, required, additionalProperties: false });

export const TOOL_DEFS = [
  { name: 'get_overview', description: 'Site, capture date, scores and how many colours, fonts and tokens this project has.', input_schema: obj() },
  { name: 'get_palette', description: 'Colour roles (primary, secondary, accent, text, background, surface) and the palette with usage share and CSS variables. Use for primary/secondary tokens.', input_schema: obj() },
  { name: 'get_typography', description: 'Font families by role, and the type scale: every size, the step ratio between sizes, the body size and the largest and smallest sizes. Weights and line heights are not stored.', input_schema: obj() },
  { name: 'get_spacing', description: 'Spacing base and scale, border radii, shadows and motion (durations, easings).', input_schema: obj() },
  { name: 'get_components', description: 'Which component types were found (buttons, inputs, cards, links, navs, badges, tables, modals, tabs, forms) and how many of each, plus corner radius for buttons, inputs and cards. Individual button variants are not stored.', input_schema: obj() },
  { name: 'get_tokens', description: 'Named design tokens (path, type, value). Optionally filter by a substring of the path.', input_schema: obj({ query: { type: 'string', description: 'Substring of the token path, e.g. color or spacing.' } }) },
  { name: 'get_accessibility', description: 'Contrast pairs that fail WCAG AA on the source site with suggested palette fixes, plus contrast of the main role pairs (text on background, primary on background, white on primary).', input_schema: obj() },
  { name: 'find_nearest_token', description: 'Nearest palette colour or scale value for a value. kind is color, spacing, radius, font-size or duration.', input_schema: obj({ value: { type: 'string', description: 'e.g. #6a5cf5, 13px, 0.45s' }, kind: { type: 'string', enum: ['color', 'spacing', 'radius', 'font-size', 'duration'] } }, ['value']) },
  { name: 'list_projects', description: 'The user\'s other saved projects (id and site) that can be compared with this one.', input_schema: obj() },
  { name: 'compare_with_project', description: 'Compare this project with another saved project of the user: role colours (with colour distance), palette overlap, fonts, scales and components.', input_schema: obj({ project_id: { type: 'string', description: 'A project id from list_projects.' } }, ['project_id']) },
  { name: 'get_preview_vars', description: 'The CSS variables and Tailwind class names available when generating a component for this project. Call this before generating UI code.', input_schema: obj() },
];

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function bad(message) {
  const e = new Error(message);
  e.toolInput = true;
  return e;
}

// deps: { loadOther(projectId) -> facts | null, listOthers() -> [{ id, rootUrl }] }
export function createToolbox(facts, { loadOther, listOthers } = {}) {
  const { brand, system, server, styles } = facts;
  const shareOf = new Map(brand.colors.map((c) => [c.hex, c.share]));

  const handlers = {
    get_overview: () => ({
      site: brand.host, capturedAt: brand.capturedAt, scores: brand.scores,
      counts: { colors: system.colors.length, fonts: system.fonts.length, fontSizes: system.sizes.length, spacing: system.spacing.length, radii: system.radii.length, shadows: brand.shadows.length, tokens: brand.tokens.length },
      droppedFields: brand.dropped,
    }),
    get_palette: () => ({
      roles: brand.roles,
      colors: system.colors.slice(0, 40).map((c) => ({ hex: c.hex, role: c.role, token: safeTokenPath(c.name), cssVar: c.cssVar, share: shareOf.get(c.hex) ?? null })),
    }),
    get_typography: () => {
      const sizes = [...brand.sizes].sort((x, y) => x - y);
      const steps = sizes.map((px, i) => ({ px, ratioToPrevious: i ? r2(px / sizes[i - 1]) : null }));
      const ratios = steps.map((s) => s.ratioToPrevious).filter((x) => x != null).sort((x, y) => x - y);
      const body = sizes.length ? sizes.reduce((best, s) => (Math.abs(s - 16) < Math.abs(best - 16) ? s : best), sizes[0]) : null;
      return {
        fonts: system.fonts.map((f) => ({ family: f.family, role: f.role, cssVar: f.cssVar, share: brand.fonts.find((x) => x.family === f.family)?.share ?? null })),
        scale: steps,
        bodySize: body,
        smallest: sizes[0] ?? null,
        largest: sizes[sizes.length - 1] ?? null,
        medianStepRatio: ratios.length ? ratios[Math.floor(ratios.length / 2)] : null,
        note: 'Font weights and line heights are not part of the saved snapshot.',
      };
    },
    get_spacing: () => ({
      spacing: { base: brand.spacing.base, scale: brand.spacing.scale },
      radii: brand.radii,
      shadows: brand.shadows,
      motion: brand.motion,
    }),
    get_components: () => ({
      counts: brand.components,
      cornerRadius: styles,
      note: 'Only counts and corner radius are stored. Individual variants (primary, ghost, size) are not in the snapshot.',
    }),
    get_tokens(input) {
      const q = typeof input.query === 'string' ? input.query.toLowerCase().slice(0, 40) : '';
      const list = brand.tokens.filter((t) => safeTokenPath(t.path) && (!q || t.path.includes(q)));
      return { total: list.length, tokens: list.slice(0, 60) };
    },
    async get_accessibility() {
      const raw = JSON.parse((await server.tools.call('list_failing_contrast_pairs', {})).content[0].text);
      const failing = (Array.isArray(raw) ? raw : []).slice(0, 25).map((p) => {
        const fg = safeHex(p?.fg);
        const bg = safeHex(p?.bg);
        const ratio = safeNumber(p?.ratio, 1, 21);
        if (!fg || !bg || ratio == null) return null;
        const sug = safeHex(p?.suggestion?.color);
        const newRatio = safeNumber(p?.suggestion?.newRatio, 1, 21);
        return { foreground: fg, background: bg, ratio, suggestion: sug && newRatio != null ? { replaceForegroundWith: sug, newRatio } : null };
      }).filter(Boolean);
      const r = brand.roles;
      const pair = (name, fg, bg) => (fg && bg ? { pair: name, foreground: fg, background: bg, ratio: contrastRatio(fg, bg) } : null);
      const pairs = [pair('text on background', r.text, r.background), pair('primary on background', r.primary, r.background), pair('white on primary', '#ffffff', r.primary), pair('text on surface', r.text, r.surface)]
        .filter(Boolean).map((p) => ({ ...p, passesAA: p.ratio >= 4.5 }));
      return { a11yScore: brand.scores.a11y, failingPairs: failing, rolePairs: pairs, thresholds: { 'AA normal text': 4.5, 'AA large text': 3 } };
    },
    async find_nearest_token(input) {
      const res = await server.tools.call('find_nearest_token', { value: input.value, kind: input.kind });
      return JSON.parse(res.content[0].text);
    },
    async list_projects() {
      const rows = listOthers ? await listOthers() : [];
      return { projects: rows.filter((r) => UUID.test(r.id)).slice(0, 30).map((r) => ({ id: r.id, site: safeHost(r.rootUrl) })) };
    },
    async compare_with_project(input) {
      if (typeof input.project_id !== 'string' || !UUID.test(input.project_id)) throw bad('project_id must be an id from list_projects');
      const other = loadOther ? await loadOther(input.project_id) : null;
      if (!other) throw bad('That project was not found or has no snapshot yet.');
      return compareFacts(facts, other);
    },
    get_preview_vars() {
      const vars = previewVars(facts);
      const colorClasses = vars.filter((v) => v.name.startsWith('--color-')).map((v) => v.name.replace('--color-', ''));
      return {
        cssVariables: vars,
        tailwind: {
          colors: colorClasses.map((n) => `bg-${n} text-${n} border-${n}`),
          fonts: ['font-heading', 'font-body'].filter((c) => vars.some((v) => v.name === `--${c}`)),
          arbitraryValues: 'Radius, spacing and text sizes are variables: rounded-[var(--radius-8)], p-[var(--space-16)], text-[length:var(--text-16)].',
        },
      };
    },
  };

  return {
    definitions: TOOL_DEFS,
    names: TOOL_DEFS.map((t) => t.name),
    // Always returns { content, isError }. Never throws.
    async run(name, input) {
      const fn = Object.hasOwn(handlers, name) ? handlers[name] : null;
      if (!fn) return { content: JSON.stringify({ error: 'Unknown tool.' }), isError: true };
      try {
        const data = await fn(input && typeof input === 'object' && !Array.isArray(input) ? input : {});
        const text = JSON.stringify({ source: 'saved design snapshot', data });
        if (text.length > MAX_RESULT_CHARS) return { content: JSON.stringify({ error: 'Result too large; ask for a narrower view.' }), isError: true };
        return { content: text, isError: false };
      } catch (err) {
        const message = err?.toolInput || err?.code === -32602 ? String(err.message).slice(0, 200) : 'The tool failed.';
        return { content: JSON.stringify({ error: message }), isError: true };
      }
    },
  };
}
