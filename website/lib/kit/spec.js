// The kit spec: everything the generator may know, and nothing else.
//
// It is built from two places, both validated before they get here:
//   - the saved snapshot, through the assistant's buildFacts (hex by regex,
//     numbers by range, font names by a strict pattern), and
//   - the capture of the source page (crops.js / capture.js), through the
//     validators in decl.js and measure.js.
// No page text and no free-form string from the site is in the spec. The
// source page's text lives next to it in `texts` and is used only by the local
// render, never sent to the model.

import { buildFacts, previewVars } from '../assistant/facts.js';
import { contrastRatio } from '../assistant/facts.js';
import { safeHex } from '../../../src/check/system.js';
import { sanitizeDecl } from './decl.js';
import { styleToDecl, stateToDecl, cleanTexts } from './measure.js';
import { KIND_ORDER } from './defs.js';

const ROLE_NAME = { primary: 'default', 'accent-solid': 'default', secondary: 'secondary', 'neutral-solid': 'secondary', outline: 'outline', ghost: 'ghost', destructive: 'destructive' };
const SHARED_BUTTON_KEYS = ['font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing', 'border-radius', 'display', 'align-items', 'justify-content', 'cursor', 'text-transform', 'white-space', 'height', 'padding'];

const onColor = (hex) => (contrastRatio(hex, '#ffffff') >= contrastRatio(hex, '#111111') ? '#ffffff' : '#111111');
const alpha = (hex, pct) => `${hex}${Math.round(pct * 2.55).toString(16).padStart(2, '0')}`;

/** CSS variables for the kit: roles and shadcn-style semantic names. */
export function kitVars(facts) {
  const { brand } = facts;
  const r = brand.roles;
  const base = previewVars(facts);
  const find = (n) => base.find((v) => v.name === n)?.value;
  const text = safeHex(r.text) || '#111111';
  const background = safeHex(r.background) || '#ffffff';
  const primary = safeHex(r.primary) || safeHex(brand.colors.find((c) => c.hex !== background && c.hex !== text)?.hex) || text;
  const surface = safeHex(r.surface) || '#f4f4f5';
  const secondary = safeHex(r.secondary) || surface;
  const accent = safeHex(r.accent) || primary;
  const vars = [
    { name: '--color-background', value: background },
    { name: '--color-foreground', value: text },
    { name: '--color-primary', value: primary },
    { name: '--color-primary-foreground', value: onColor(primary) },
    { name: '--color-secondary', value: secondary },
    { name: '--color-secondary-foreground', value: onColor(secondary) },
    { name: '--color-accent', value: accent },
    { name: '--color-accent-foreground', value: onColor(accent) },
    { name: '--color-surface', value: surface },
    { name: '--color-muted', value: surface },
    { name: '--color-muted-foreground', value: alpha(text, 62) },
    { name: '--color-border', value: alpha(text, 16) },
    { name: '--color-ring', value: primary },
    { name: '--color-destructive', value: '#dc2626' },
    { name: '--color-destructive-foreground', value: '#ffffff' },
  ];
  const keep = (n) => { const v = find(n); if (v) vars.push({ name: n, value: v }); };
  keep('--font-heading');
  keep('--font-body');
  vars.push({ name: '--font-mono', value: "'ui-monospace', menlo, consolas, monospace" });
  for (const v of base) if (/^--(radius|space|text)-\d+$/.test(v.name)) vars.push(v);
  return vars;
}

function pickRadiusVar(vars, px) {
  const sizes = vars.filter((v) => v.name.startsWith('--radius-')).map((v) => parseFloat(v.value));
  return sizes.includes(px) ? `var(--radius-${px})` : `${px}px`;
}

function sharedAndVariant(decl) {
  const shared = {};
  const own = {};
  for (const [k, v] of Object.entries(decl)) (SHARED_BUTTON_KEYS.includes(k) ? shared : own)[k] = v;
  return { shared, own };
}

function uniqueName(taken, want) {
  if (!taken.has(want)) return want;
  for (let i = 2; i < 9; i++) if (!taken.has(`${want}-${i}`)) return `${want}-${i}`;
  return `${want}-x`;
}

// A probed control (from captureComponentStates) that matches a button crop by its default reading.
function probeFor(states, kindName, raw) {
  const bg = raw?.['background-color'];
  return (states || []).filter((s) => s.type === kindName).find((s) => !bg || !s.default || s.default.backgroundColor === bg) || null;
}

function statesOf(probe) {
  if (!probe) return {};
  const out = {};
  for (const name of ['hover', 'focus', 'disabled']) {
    const st = probe.states?.[name];
    if (!st?.present) continue;
    let decl = stateToDecl(st.changes);
    // The page's disabled control is often a different variant from the one being
    // described, so only its fade carries over, not its colours.
    if (name === 'disabled') decl = decl.opacity != null ? { opacity: decl.opacity } : {};
    if (name === 'focus' && st.ring && !decl['outline-style'] && st.ring.source === 'outline' && !st.ring.browserDefault) {
      Object.assign(decl, sanitizeDecl({ 'outline-style': 'solid', 'outline-width': st.ring.width, 'outline-offset': st.ring.offset }).decl);
    }
    if (Object.keys(decl).length) out[name] = decl;
  }
  return out;
}

/**
 * @param facts   buildFacts() of the snapshot
 * @param capture { crops: [{ id, kind, variant?, role?, box, backdrop, texts, style, parts }], buttonSizes, states }
 *                or null when the source could not be read
 */
export function buildSpec({ facts, capture = null, snapshotUrl = '' }) {
  const vars = kitVars(facts);
  const tokens = { fontHeading: facts.brand.roles.fontHeading || null };
  const measured = {};
  const crops = [];
  const texts = {};

  const byKind = (k) => (capture?.crops || []).filter((c) => c.kind === k);

  // button
  const buttons = byKind('button').slice(0, 5);
  if (buttons.length) {
    const taken = new Set();
    const variants = [];
    let shared = null;
    for (const c of buttons) {
      const name = uniqueName(taken, ROLE_NAME[c.role] || 'default');
      taken.add(name);
      const decl = styleToDecl(c.style, { kind: 'control', tokens });
      const split = sharedAndVariant(decl);
      shared ||= split.shared;
      const st = statesOf(probeFor(capture.states, 'button', c.style));
      variants.push({ name, role: c.role || 'primary', style: split.own, ...st });
      crops.push({ id: c.id, kind: 'button', variant: name, box: c.box, backdrop: c.backdrop });
      texts[c.id] = cleanTexts(c.texts);
    }
    measured.button = { variants, shared: shared || {}, sizes: (capture.buttonSizes || []).slice(0, 5) };
  }

  const single = (kind, styleKind) => {
    const c = byKind(kind)[0];
    if (!c) return;
    const entry = { style: styleToDecl(c.style, { kind: styleKind, tokens }) };
    if (kind === 'input' || kind === 'badge') Object.assign(entry, statesOf(probeFor(capture.states, kind, c.style)));
    const parts = {};
    for (const [name, raw] of Object.entries(c.parts || {})) parts[name] = { style: styleToDecl(raw, { kind: 'block', tokens }) };
    entry.parts = parts;
    measured[kind] = entry;
    crops.push({ id: c.id, kind, box: c.box, backdrop: c.backdrop });
    texts[c.id] = cleanTexts(c.texts);
  };
  single('input', 'field');
  single('badge', 'control');
  for (const k of ['card', 'nav', 'hero', 'section']) single(k, 'block');

  return {
    host: facts.brand.host,
    url: String(snapshotUrl || '').slice(0, 300),
    vars,
    allowedVars: vars.map((v) => v.name),
    motion: facts.brand.motion || {},
    measured,
    crops,
    texts,
    kinds: KIND_ORDER.slice(),
    measuredKinds: Object.keys(measured),
  };
}

export { pickRadiusVar };

/** The part of the spec the model sees: validated values only, no texts. */
export function specForModel(spec) {
  const { texts, crops, ...rest } = spec;
  return { ...rest, crops: crops.map((c) => ({ id: c.id, kind: c.kind, variant: c.variant ?? null, width: c.box?.w, height: c.box?.h })) };
}
