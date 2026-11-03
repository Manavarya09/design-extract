// suggest_component: a starting point for a common component, written only
// with the brand's tokens. Deterministic templates, no model call, so it is
// instant, free and always on brand. Agents adapt it; check_snippet verifies.

import { varFor } from './rules.js';
import { pick } from './tokens.js';

export const COMPONENTS = ['button', 'input', 'card', 'badge', 'link', 'alert', 'nav', 'modal', 'tabs', 'table'];
export const FRAMEWORKS = ['css', 'react', 'tailwind'];

const ALIASES = { btn: 'button', cta: 'button', textfield: 'input', field: 'input', 'text-input': 'input', panel: 'card', tile: 'card', chip: 'badge', tag: 'badge', pill: 'badge', anchor: 'link', toast: 'alert', banner: 'alert', notice: 'alert', navbar: 'nav', header: 'nav', navigation: 'nav', dialog: 'modal', popup: 'modal', tab: 'tabs', grid: 'table', datatable: 'table' };

export function resolveComponent(name) {
  const raw = String(name || '').toLowerCase().replace(/[^a-z-]/g, '').slice(0, 40);
  if (raw === 'tab' || raw === 'tabs') return 'tabs';
  for (const k of [raw, raw.replace(/s$/, '')]) {
    if (COMPONENTS.includes(k)) return k;
    if (ALIASES[k]) return ALIASES[k];
  }
  return null;
}

// The design decisions every template shares, resolved from the rules once.
function tokens(rules) {
  const v = (x, fallback) => (x ? `var(${x.var})` : fallback);
  const scaleVar = (arr, prefix, want) => {
    if (!arr.length) return `${want}px`;
    let best = arr[0];
    for (const e of arr) if (Math.abs(e.px - want) < Math.abs(best.px - want)) best = e;
    return `var(${best.cssVar || `--${prefix}-${best.px}`})`;
  };
  const font = rules.typography.families.find((f) => f.role === 'body') || rules.typography.families[0];
  const fontIdx = rules.typography.families.indexOf(font);
  return {
    primary: v(pick(rules, 'primary', 'accent'), 'currentColor'),
    onPrimary: v(pick(rules, 'on-primary'), '#fff'),
    text: v(pick(rules, 'text'), 'inherit'),
    muted: v(pick(rules, 'text-muted', 'secondary'), 'inherit'),
    surface: v(pick(rules, 'surface', 'background', 'bg'), 'transparent'),
    bg: v(pick(rules, 'bg', 'background', 'surface'), 'transparent'),
    border: v(pick(rules, 'border', 'border-strong', 'surface'), 'currentColor'),
    danger: v(pick(rules, 'danger', 'primary'), 'currentColor'),
    font: font ? `var(${font.cssVar || `--font-${font.role || fontIdx + 1}`})` : 'inherit',
    s1: scaleVar(rules.spacing, 'space', 4),
    s2: scaleVar(rules.spacing, 'space', 8),
    s3: scaleVar(rules.spacing, 'space', 12),
    s4: scaleVar(rules.spacing, 'space', 16),
    s6: scaleVar(rules.spacing, 'space', 24),
    r: scaleVar(rules.radii.filter((x) => x.px < 999), 'radius', 8),
    rFull: rules.radii.find((x) => x.px >= 999) ? `var(${rules.radii.find((x) => x.px >= 999).cssVar || '--radius-999'})` : '999px',
    t: scaleVar(rules.typography.sizes, 'font-size', 14),
    tLg: scaleVar(rules.typography.sizes, 'font-size', 20),
  };
}

const CSS = {
  button: (t) => `.button {\n  display: inline-flex; align-items: center; gap: ${t.s2};\n  padding: ${t.s2} ${t.s4};\n  border: 0; border-radius: ${t.r};\n  background: ${t.primary}; color: ${t.onPrimary};\n  font-family: ${t.font}; font-size: ${t.t}; font-weight: 600;\n  cursor: pointer;\n}\n.button:focus-visible { outline: 2px solid ${t.primary}; outline-offset: 2px; }\n.button[disabled] { opacity: .5; cursor: not-allowed; }`,
  input: (t) => `.input {\n  width: 100%; padding: ${t.s2} ${t.s3};\n  border: 1px solid ${t.border}; border-radius: ${t.r};\n  background: ${t.surface}; color: ${t.text};\n  font-family: ${t.font}; font-size: ${t.t};\n}\n.input:focus { outline: 2px solid ${t.primary}; outline-offset: 1px; }\n.input[aria-invalid="true"] { border-color: ${t.danger}; }`,
  card: (t) => `.card {\n  padding: ${t.s6};\n  border: 1px solid ${t.border}; border-radius: ${t.r};\n  background: ${t.surface}; color: ${t.text};\n  font-family: ${t.font};\n}\n.card h3 { margin: 0 0 ${t.s2}; font-size: ${t.tLg}; }\n.card p { margin: 0; color: ${t.muted}; font-size: ${t.t}; }`,
  badge: (t) => `.badge {\n  display: inline-flex; padding: ${t.s1} ${t.s2};\n  border-radius: ${t.rFull};\n  background: ${t.primary}; color: ${t.onPrimary};\n  font-family: ${t.font}; font-size: ${t.t}; font-weight: 600;\n}`,
  link: (t) => `.link { color: ${t.primary}; text-decoration: underline; text-underline-offset: 2px; font-family: ${t.font}; }\n.link:focus-visible { outline: 2px solid ${t.primary}; outline-offset: 2px; }`,
  alert: (t) => `.alert {\n  display: flex; gap: ${t.s3}; padding: ${t.s3} ${t.s4};\n  border: 1px solid ${t.border}; border-left: 4px solid ${t.primary}; border-radius: ${t.r};\n  background: ${t.surface}; color: ${t.text}; font-family: ${t.font}; font-size: ${t.t};\n}\n.alert[data-tone="danger"] { border-left-color: ${t.danger}; }`,
  nav: (t) => `.nav {\n  display: flex; align-items: center; justify-content: space-between; gap: ${t.s4};\n  padding: ${t.s3} ${t.s6};\n  background: ${t.bg}; color: ${t.text}; font-family: ${t.font};\n  border-bottom: 1px solid ${t.border};\n}\n.nav a { color: inherit; font-size: ${t.t}; text-decoration: none; padding: ${t.s2}; border-radius: ${t.r}; }\n.nav a[aria-current="page"] { color: ${t.primary}; }`,
  modal: (t) => `.modal-backdrop { position: fixed; inset: 0; display: grid; place-items: center; background: rgb(0 0 0 / .5); }\n.modal {\n  width: min(520px, calc(100vw - ${t.s6})); padding: ${t.s6};\n  border-radius: ${t.r}; background: ${t.surface}; color: ${t.text}; font-family: ${t.font};\n}\n.modal h2 { margin: 0 0 ${t.s3}; font-size: ${t.tLg}; }`,
  tabs: (t) => `.tabs { display: flex; gap: ${t.s1}; border-bottom: 1px solid ${t.border}; font-family: ${t.font}; }\n.tab { padding: ${t.s2} ${t.s4}; border: 0; background: none; color: ${t.muted}; font-size: ${t.t}; cursor: pointer; }\n.tab[aria-selected="true"] { color: ${t.primary}; box-shadow: inset 0 -2px 0 ${t.primary}; }`,
  table: (t) => `.table { width: 100%; border-collapse: collapse; font-family: ${t.font}; font-size: ${t.t}; color: ${t.text}; }\n.table th, .table td { padding: ${t.s2} ${t.s3}; border-bottom: 1px solid ${t.border}; text-align: left; }\n.table th { color: ${t.muted}; font-weight: 600; }`,
};

const MARKUP = {
  button: '<button type="button" className="button">Continue</button>',
  input: '<input className="input" type="text" aria-label="Email" />',
  card: '<article className="card"><h3>Title</h3><p>Supporting text.</p></article>',
  badge: '<span className="badge">New</span>',
  link: '<a className="link" href="/docs">Read the docs</a>',
  alert: '<div className="alert" role="status">Saved.</div>',
  nav: '<nav className="nav" aria-label="Main"><a href="/" aria-current="page">Home</a><a href="/pricing">Pricing</a></nav>',
  modal: '<div className="modal-backdrop"><div className="modal" role="dialog" aria-modal="true" aria-labelledby="m-title"><h2 id="m-title">Title</h2></div></div>',
  tabs: '<div className="tabs" role="tablist"><button className="tab" role="tab" aria-selected="true">One</button><button className="tab" role="tab" aria-selected="false">Two</button></div>',
  table: '<table className="table"><thead><tr><th>Name</th></tr></thead><tbody><tr><td>Row</td></tr></tbody></table>',
};

const TW = {
  button: (r) => `<button type="button" className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-${tw(r, 'primary')} text-${tw(r, 'on-primary')} font-semibold">Continue</button>`,
};
function tw(rules, role) {
  const i = rules.palette.findIndex((c) => c.role === role);
  return i < 0 ? 'current' : varFor(rules.palette[i], i).replace(/^--(color-)?/, '');
}

export function suggestComponent(rules, name, framework = 'css') {
  const key = resolveComponent(name);
  if (!key) return { found: false, known: COMPONENTS, hint: 'Pick one of the known names, or build from get_tokens and verify with check_snippet.' };
  const fw = FRAMEWORKS.includes(framework) ? framework : 'css';
  const t = tokens(rules);
  const css = CSS[key](t);
  const used = [...new Set(css.match(/var\(--[a-z0-9-]+\)/g) || [])];
  if (fw === 'tailwind' && key === 'button') {
    return { found: true, component: key, framework: 'tailwind', code: TW.button(rules), tokens: used, note: 'Uses the @theme names from get_tokens format=tailwind.' };
  }
  if (fw === 'react') {
    const pascal = key[0].toUpperCase() + key.slice(1);
    const code = `// ${pascal}.css\n${css}\n\n// ${pascal}.jsx\nimport './${pascal}.css';\nexport function ${pascal}(props) {\n  return (${MARKUP[key].replace('>', ' {...props}>')});\n}`;
    return { found: true, component: key, framework: 'react', code, tokens: used };
  }
  return { found: true, component: key, framework: 'css', code: `${css}\n\n/* markup */\n/* ${MARKUP[key].replaceAll('className', 'class')} */`, tokens: used };
}
