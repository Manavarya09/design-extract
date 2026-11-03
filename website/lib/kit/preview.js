// The document shown in the gallery iframe and rendered for the fidelity
// measurement. It is plain HTML and CSS: no script runs, nothing is fetched.
//
// The iframe uses sandbox="" (every restriction on: no scripts, no forms, no
// popups, no same-origin) and the document carries a CSP that allows nothing
// but inline styles and data: images. Hover and keyboard focus still work,
// because those are CSS. The tokens come in as variables and are checked again
// here even though the server already did.

import { KINDS, KIND_ORDER, RESET_CSS, defToCss, sampleHtml } from './defs.js';

export const PREVIEW_SANDBOX = '';

export const PREVIEW_CSP = [
  "default-src 'none'",
  "style-src 'unsafe-inline'",
  'img-src data:',
  'font-src data:',
  "connect-src 'none'",
  "form-action 'none'",
  "base-uri 'none'",
].join('; ');

const NAME_RE = /^--(color|font|radius|space|text)-[a-z0-9-]{1,30}$/;
const VALUE_RE = /^(#[0-9a-f]{6}([0-9a-f]{2})?|\d{1,4}(\.\d{1,2})?px|'[A-Za-z0-9 _-]{1,40}', [a-z, -]{1,80})$/;

export function cleanVars(vars) {
  if (!Array.isArray(vars)) return [];
  return vars
    .filter((v) => v && typeof v.name === 'string' && typeof v.value === 'string' && NAME_RE.test(v.name) && VALUE_RE.test(v.value))
    .slice(0, 80)
    .map((v) => ({ name: v.name, value: v.value }));
}

export const varsCss = (vars) => `:root{${cleanVars(vars).map((v) => `${v.name}:${v.value}`).join(';')}}`;

/** Every component's CSS, button first so the others can rely on it. */
export function kitCss(defs) {
  const order = ['button', ...KIND_ORDER.filter((k) => k !== 'button')];
  return order.filter((k) => defs?.[k]).map((k) => defToCss(k, defs[k])).join('\n');
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const hex = (s, fallback) => (/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(String(s)) ? String(s) : fallback);

/**
 * A full document. `body` is markup built by sampleHtml (text already escaped);
 * `background` is the page colour behind the component.
 */
export function buildKitDoc({ vars, defs, body, background = '#ffffff', pad = 16, width = null, layout = '' }) {
  const bg = hex(background, '#ffffff');
  const frame = `html,body{background:${bg}}body{padding:${Math.max(0, Math.min(64, Number(pad) || 0))}px;font-family:var(--font-body,ui-sans-serif,system-ui,sans-serif);color:var(--color-text,#111)}#dl-host{${width ? `width:${Math.max(1, Math.min(2400, Math.round(Number(width))))}px;` : 'display:inline-block;'}}${layout}`;
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="${esc(PREVIEW_CSP)}"><style>${varsCss(vars)}${RESET_CSS}${kitCss(defs)}${frame}</style></head><body><div id="dl-host">${body}</div></body></html>`;
}

/** A gallery page for one component: the states and variants, labelled. */
export function buildGalleryDoc({ vars, defs, kind, background = '#ffffff', texts = null }) {
  const def = defs?.[kind];
  if (!def || !KINDS[kind]) return buildKitDoc({ vars, defs, body: '', background });
  const button = defs.button || null;
  const cell = (label, html) => `<div class="g-cell"><div class="g-sample">${html}</div><span class="g-label">${esc(label)}</span></div>`;
  const cells = [];
  const opt = { texts, button };
  if (KINDS[kind].variants) {
    for (const v of Object.keys(def.variants || {})) cells.push(cell(v, sampleHtml(kind, def, { ...opt, variant: v })));
  } else {
    cells.push(cell('default', sampleHtml(kind, def, opt)));
  }
  const v0 = def.defaultVariant;
  if (KINDS[kind].sizes) {
    for (const s of Object.keys(def.sizes || {})) cells.push(cell(`size ${s}`, sampleHtml(kind, def, { ...opt, variant: v0, size: s })));
  }
  if (kind === 'button' || kind === 'input' || kind === 'badge') {
    cells.push(cell('hover', sampleHtml(kind, def, { ...opt, variant: v0, state: 'hover' })));
    if (kind !== 'badge') cells.push(cell('focus', sampleHtml(kind, def, { ...opt, variant: v0, state: 'focus' })));
    if (kind !== 'badge') cells.push(cell('disabled', sampleHtml(kind, def, { ...opt, variant: v0, state: 'disabled' })));
  }
  const wide = !KINDS[kind].inline;
  const layout = `#dl-host{display:block}.g-grid{display:grid;gap:20px;grid-template-columns:${wide ? '1fr' : 'repeat(auto-fill,minmax(180px,1fr))'}}.g-cell{display:flex;flex-direction:column;gap:8px;align-items:flex-start}.g-sample{max-width:100%;overflow:auto}.g-label{font:12px ui-monospace,monospace;opacity:.6}`;
  return buildKitDoc({ vars, defs, body: `<div class="g-grid">${cells.join('')}</div>`, background, pad: 20, layout });
}
