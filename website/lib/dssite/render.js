// Draws the pages of a docs site as HTML strings from a document (doc.js).
// One renderer serves both the hosted shell (which injects the strings) and
// the static ZIP export, so the two can never drift apart. Pure and
// browser-safe: no Node imports. Everything that comes from the document is
// escaped, and values placed in style attributes are numbers, validated hex
// colours or sanitised font names.

import { contrast, ensureContrast, isHex, onColor, ramp, rating, round1 } from './color.js';
import { curvePath, easingName, easingPoints } from './easing.js';
import { DOWNLOADS } from './downloads-meta.js';
import { normalizeBrand } from './brand.js';
import { PAGES, availablePages } from './refs.js';

export function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const n = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
const px = (v) => `${Math.round(n(v) * 100) / 100}px`;
const rem = (v) => `${Math.round((n(v) / 16) * 1000) / 1000}rem`;
const pct = (v) => `${Math.round(n(v) * 1000) / 10}%`;
const fontCss = (f) => (f ? `"${String(f).replace(/[^A-Za-z0-9 ._-]/g, '')}", ` : '');
const stack = (f) => `${fontCss(f)}system-ui, -apple-system, "Segoe UI", sans-serif`;

export function shadowCss(shadow) {
  return shadow.layers.map((l) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(l.color.slice(i, i + 2), 16));
    return `${l.inset ? 'inset ' : ''}${px(l.x)} ${px(l.y)} ${px(l.blur)} ${px(l.spread)} rgba(${r}, ${g}, ${b}, ${n(l.a, 1)})`;
  }).join(', ');
}

const badge = (ok, yes, no) => `<span class="ds-badge ${ok ? 'ds-pass' : 'ds-fail'}"><span aria-hidden="true">${ok ? '&#10003;' : '&#10005;'}</span> ${esc(ok ? yes : no)}</span>`;

const ROLE_LABEL = {
  primary: 'Primary', secondary: 'Secondary', accent: 'Accent', text: 'Text', background: 'Background', surface: 'Surface',
};

// ---- derived data (shared by pages, search and tests) ----------------------

export function colorRoles(doc) {
  const bg = doc.roles?.background || '#ffffff';
  return Object.entries(ROLE_LABEL)
    .filter(([k]) => isHex(doc.roles?.[k]))
    .map(([k, label]) => {
      const hex = doc.roles[k];
      const ratio = round1(contrast(hex, bg));
      return { role: k, label, hex, ratio, ...rating(ratio) };
    });
}

export function palette(doc) {
  const roleHexes = new Set(Object.values(doc.roles || {}).filter(isHex));
  return (doc.colors || []).map((c, i) => ({
    ...c, name: `Colour ${i + 1}`, role: roleHexes.has(c.hex) ? Object.entries(doc.roles).find(([, v]) => v === c.hex)?.[0] : null,
    ramp: ramp(c.hex), on: onColor(c.hex),
  }));
}

// Pairs worth checking. Only pairs that exist in the document appear.
export function contrastPairs(doc) {
  const r = doc.roles || {};
  const bg = isHex(r.background) ? r.background : '#ffffff';
  const pairs = [];
  const add = (label, fg, back) => {
    if (!isHex(fg) || !isHex(back) || fg === back) return;
    const ratio = round1(contrast(fg, back));
    pairs.push({ label, fg, bg: back, ratio, ...rating(ratio) });
  };
  add('Text on background', r.text, bg);
  if (r.surface) add('Text on surface', r.text, r.surface);
  add('Primary on background', r.primary, bg);
  if (isHex(r.primary)) add('Button text on primary', onColor(r.primary), r.primary);
  add('Secondary on background', r.secondary, bg);
  add('Accent on background', r.accent, bg);
  return pairs;
}

const SIZE_NAMES = ['2xs', 'xs', 'sm', 'base', 'md', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl', '6xl', '7xl', '8xl', '9xl'];
export function typeScale(doc) {
  const sizes = [...new Set(doc.sizes || [])].sort((a, b) => a - b);
  const baseIdx = Math.max(0, sizes.findIndex((s) => s >= 16));
  return sizes.map((s, i) => ({ px: s, name: SIZE_NAMES[Math.min(Math.max(i - baseIdx + 3, 0), SIZE_NAMES.length - 1)] || `step-${i + 1}` }));
}

const RADIUS_NAMES = ['xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl'];
export function radiusScale(doc) {
  return [...new Set(doc.radii || [])].sort((a, b) => a - b)
    .map((v, i) => ({ px: v, name: v >= 999 ? 'full' : RADIUS_NAMES[Math.min(i, RADIUS_NAMES.length - 1)] }));
}

export function borderTokens(doc) {
  return Object.entries(doc.tokens || {}).filter(([, t]) => t.type === 'border' || /border/i.test(t.type))
    .map(([name, t]) => ({ name, value: typeof t.value === 'object' ? JSON.stringify(t.value) : String(t.value) })).slice(0, 12);
}

// What the component demos are drawn from: the document's own tokens.
export function demoTokens(doc) {
  const r = doc.roles || {};
  const primary = isHex(r.primary) ? r.primary : (isHex(r.accent) ? r.accent : '#8a4fe0');
  const bg = isHex(r.background) ? r.background : '#ffffff';
  const text = isHex(r.text) ? r.text : onColor(bg);
  const radius = doc.componentStyles?.buttons?.radius ?? doc.radii?.[Math.min(1, (doc.radii || []).length - 1)] ?? 8;
  return {
    primary, on: onColor(primary), bg, text, radius,
    surface: isHex(r.surface) ? r.surface : bg,
    cardRadius: doc.componentStyles?.cards?.radius ?? radius,
    inputRadius: doc.componentStyles?.inputs?.radius ?? radius,
    font: r.fontBody || doc.fonts?.[0]?.family || null,
    border: ensureContrast(text, bg, 3) === text ? text : ensureContrast(text, bg, 3),
    shadow: doc.shadows?.[0] ? shadowCss(doc.shadows[0]) : 'none',
  };
}

// ---- pages -----------------------------------------------------------------

const section = (title, body, lead = '') => `<section class="ds-section"><h2>${esc(title)}</h2>${lead ? `<p class="ds-lead">${lead}</p>` : ''}${body}</section>`;
const empty = (msg) => `<p class="ds-empty">${esc(msg)}</p>`;

function overview(doc, ctx) {
  const roles = colorRoles(doc);
  const stats = [
    ['Colours', (doc.colors || []).length],
    ['Type families', (doc.fonts || []).length],
    ['Type sizes', (doc.sizes || []).length],
    ['Spacing steps', (doc.spacing?.scale || []).length],
    ['Radii', (doc.radii || []).length],
    ['Shadows', (doc.shadows || []).length],
    ['Easings', (doc.motion?.easings || []).length],
  ];
  if (doc.scores?.overall != null) stats.push(['Design score', `${Math.round(doc.scores.overall)}/100`]);
  if (doc.scores?.a11y != null) stats.push(['Accessibility', `${Math.round(doc.scores.a11y)}/100`]);
  const strip = roles.length
    ? `<div class="ds-strip" role="list" aria-label="Brand colours">${roles.map((r) => `<div role="listitem" class="ds-strip-i" style="background:${r.hex};color:${onColor(r.hex)}"><span>${esc(r.label)}</span><code>${esc(r.hex)}</code></div>`).join('')}</div>`
    : '';
  const cards = ctx.pages.filter((p) => p.id !== 'overview').map((p) => `<a class="ds-card ds-link-card" href="${esc(ctx.href(p.id))}"><strong>${esc(p.label)}</strong><span>${esc(PAGE_BLURB[p.id] || '')}</span></a>`).join('');
  return `<section class="ds-section ds-hero">
    <p class="ds-eyebrow">Design system</p>
    <h1>${esc(ctx.site.title)}</h1>
    <p class="ds-lead">Colours, type, spacing, shape, motion and components read from ${doc.url ? `<a href="${esc(safeHref(doc.url))}" rel="noopener noreferrer">${esc(hostOnly(doc.url))}</a>` : 'the site'}, as living documentation you can search, theme and download.</p>
    ${strip}
  </section>
  <section class="ds-section"><h2>At a glance</h2><div class="ds-stats">${stats.map(([k, v]) => `<div class="ds-stat"><strong>${esc(v)}</strong><span>${esc(k)}</span></div>`).join('')}</div></section>
  <section class="ds-section"><h2>Explore</h2><div class="ds-grid">${cards}</div></section>`;
}

const PAGE_BLURB = {
  colors: 'Ramps, roles and contrast checks',
  typography: 'Families, scale and specimens',
  spacing: 'The spacing scale and base unit',
  shape: 'Corner radii, shadows and borders',
  motion: 'Durations and live easing curves',
  components: 'Buttons, inputs and cards with states',
  icons: 'The icon set found on the site',
  voice: 'Tone, verbs and headline style',
  changelog: 'Confirmed design changes over time',
  downloads: 'Tokens in every format',
};

function colors(doc) {
  const roles = colorRoles(doc);
  const rolesHtml = roles.length ? `<div class="ds-table-wrap"><table class="ds-table"><caption class="ds-sr">Colour roles with contrast against the background</caption><thead><tr><th scope="col">Role</th><th scope="col">Colour</th><th scope="col">Contrast on background</th></tr></thead><tbody>${roles.map((r) => `<tr><th scope="row">${esc(r.label)}</th><td><span class="ds-chip" style="background:${r.hex}" aria-hidden="true"></span> <code>${esc(r.hex)}</code></td><td>${r.role === 'background' ? '<span class="ds-muted">the reference</span>' : `${esc(r.ratio)}:1 ${badge(r.aa, 'AA', 'Below AA')}`}</td></tr>`).join('')}</tbody></table></div>` : empty('No colour roles were found in this snapshot.');
  const pal = palette(doc);
  const palHtml = pal.length ? `<div class="ds-ramps">${pal.map((c) => `<div class="ds-ramp-row"><div class="ds-ramp-h"><span class="ds-chip" style="background:${c.hex}" aria-hidden="true"></span><strong>${esc(c.role ? ROLE_LABEL[c.role] : c.name)}</strong><code>${esc(c.hex)}</code><span class="ds-muted">${pct(c.share)} of the page</span></div><div class="ds-ramp" role="list" aria-label="Ramp for ${esc(c.hex)}">${c.ramp.map((s) => `<div role="listitem" class="ds-ramp-s${s.base ? ' is-base' : ''}" style="background:${s.hex};color:${onColor(s.hex)}" title="${s.step} ${s.hex}"><span>${s.step}</span><code>${esc(s.hex.slice(1))}</code></div>`).join('')}</div></div>`).join('')}</div>` : empty('No palette was found in this snapshot.');
  const pairs = contrastPairs(doc);
  const pairsHtml = pairs.length ? `<div class="ds-grid">${pairs.map((p) => `<div class="ds-card"><div class="ds-pair" style="background:${p.bg};color:${p.fg}"><span class="ds-pair-aa">Aa</span><span>${esc(p.label)}</span></div><p class="ds-pair-r"><strong>${esc(p.ratio)}:1</strong> ${badge(p.aa, 'AA text', 'Fails AA text')} ${badge(p.large, 'Large text / UI', 'Fails large text')} ${badge(p.aaa, 'AAA', 'Below AAA')}</p></div>`).join('')}</div>` : empty('There were not enough roles to check contrast.');
  return `<h1 class="ds-h1">Colours</h1>${section('Roles', rolesHtml, 'The colours the site uses for specific jobs.')}${section('Palette and ramps', palHtml, 'Every colour with an eleven step ramp. The marked step is the colour as found.')}${section('Contrast', pairsHtml, 'WCAG 2 contrast ratios for the pairs that matter. Normal text needs 4.5:1, large text and UI need 3:1.')}`;
}

function typography(doc) {
  const heading = doc.roles?.fontHeading;
  const body = doc.roles?.fontBody;
  const fams = (doc.fonts || []).map((f) => {
    const role = f.family === heading && f.family === body ? 'Headings and body' : f.family === heading ? 'Headings' : f.family === body ? 'Body' : 'Supporting';
    return `<div class="ds-card ds-spec"><p class="ds-muted">${esc(role)} &middot; ${pct(f.share)} of text</p><p class="ds-spec-aa" style="font-family:${stack(f.family)}" aria-hidden="true">Aa</p><h3>${esc(f.family)}</h3><p class="ds-spec-line" style="font-family:${stack(f.family)}">The quick brown fox jumps over the lazy dog. 0123456789</p><p class="ds-spec-w" style="font-family:${stack(f.family)}"><span style="font-weight:400">Regular</span> <span style="font-weight:500">Medium</span> <span style="font-weight:600">Semibold</span> <span style="font-weight:700">Bold</span></p></div>`;
  }).join('');
  const scale = typeScale(doc);
  const body0 = body || doc.fonts?.[0]?.family;
  const scaleHtml = scale.length ? `<div class="ds-type-list">${[...scale].reverse().map((s) => `<div class="ds-type-row"><div class="ds-type-meta"><code>${esc(s.name)}</code><span>${esc(px(s.px))} &middot; ${esc(rem(s.px))}</span></div><div class="ds-type-sample" style="font-family:${stack(s.px >= 24 ? (heading || body0) : body0)};font-size:${px(Math.min(s.px, 72))}">Design systems, documented</div></div>`).join('')}</div>` : empty('No type sizes were found in this snapshot.');
  return `<h1 class="ds-h1">Typography</h1>${section('Families', fams ? `<div class="ds-grid">${fams}</div>` : empty('No fonts were found in this snapshot.'), 'Specimens render in the real typeface when it is installed, and fall back to the system font otherwise.')}${section('Type scale', scaleHtml, 'Sizes found on the site. Samples are capped at 72px.')}`;
}

function spacing(doc) {
  const sc = [...new Set(doc.spacing?.scale || [])].sort((a, b) => a - b);
  const max = Math.max(1, ...sc);
  const base = doc.spacing?.base;
  const rows = sc.length ? `<div class="ds-space-list">${sc.map((v, i) => `<div class="ds-space-row"><code>space-${i + 1}</code><div class="ds-space-bar" style="width:${Math.max(2, (v / max) * 100)}%" role="img" aria-label="${esc(px(v))}"></div><span>${esc(px(v))} <span class="ds-muted">${esc(rem(v))}${base ? ` &middot; ${Math.round((v / base) * 100) / 100}&times; base` : ''}</span></span></div>`).join('')}</div>` : empty('No spacing scale was found in this snapshot.');
  const layout = base ? `<div class="ds-card"><p><strong>${esc(px(base))}</strong> base unit. Margins, gaps and padding step in multiples of it, which keeps layouts on a shared grid.</p><div class="ds-grid-demo" style="--u:${px(base)}" aria-hidden="true">${Array.from({ length: 24 }, () => '<i></i>').join('')}</div></div>` : '';
  return `<h1 class="ds-h1">Spacing and layout</h1>${section('Spacing scale', rows, 'Distances used between elements.')}${layout ? section('Base grid', layout) : ''}`;
}

function shape(doc) {
  const rad = radiusScale(doc);
  const radHtml = rad.length ? `<div class="ds-shapes">${rad.map((r) => `<figure class="ds-shape"><div class="ds-shape-box" style="border-radius:${px(r.px)}"></div><figcaption><code>${esc(r.name)}</code> ${esc(px(r.px))}</figcaption></figure>`).join('')}</div>` : empty('No corner radii were found in this snapshot.');
  const sh = (doc.shadows || []);
  const shHtml = sh.length ? `<div class="ds-shapes">${sh.map((s, i) => `<figure class="ds-shape"><div class="ds-shape-box ds-shape-shadow" style="box-shadow:${shadowCss(s)}"></div><figcaption><code>shadow-${i + 1}</code><span class="ds-code-line">${esc(shadowCss(s))}</span></figcaption></figure>`).join('')}</div>` : empty('No shadows were found in this snapshot.');
  const bt = borderTokens(doc);
  const bHtml = bt.length ? `<div class="ds-table-wrap"><table class="ds-table"><thead><tr><th scope="col">Token</th><th scope="col">Value</th></tr></thead><tbody>${bt.map((b) => `<tr><th scope="row"><code>${esc(b.name)}</code></th><td>${esc(b.value)}</td></tr>`).join('')}</tbody></table></div>` : empty('This snapshot has no border tokens. Borders appear here when the extraction finds them.');
  return `<h1 class="ds-h1">Radii, shadows and borders</h1>${section('Corner radii', radHtml)}${section('Shadows', shHtml)}${section('Borders', bHtml)}`;
}

function motion(doc) {
  const d = doc.motion?.durations || [];
  const maxD = Math.max(1, ...d);
  const dur = d.length ? `<div class="ds-space-list">${d.map((v, i) => `<div class="ds-space-row"><code>duration-${i + 1}</code><div class="ds-space-bar" style="width:${Math.max(3, (v / maxD) * 100)}%" role="img" aria-label="${v} milliseconds"></div><span>${v}ms</span></div>`).join('')}</div>` : empty('No durations were found in this snapshot.');
  const mid = d.length ? d[Math.floor(d.length / 2)] : 600;
  const dots = Math.min(2400, Math.max(700, mid * 3));
  const eas = (doc.motion?.easings || []);
  const easHtml = eas.length ? `<div class="ds-grid">${eas.map((e, i) => {
    const pts = easingPoints(e);
    const curve = pts ? `<svg viewBox="-6 -6 112 112" class="ds-curve" role="img" aria-label="Curve for ${esc(e)}"><path d="M0 100 L100 0" class="ds-curve-ref"/><path d="${curvePath(pts)}" class="ds-curve-p"/></svg>` : '';
    return `<div class="ds-card ds-ease"><div class="ds-ease-h"><strong>ease-${i + 1}</strong><span class="ds-muted">${esc(easingName(e))}</span></div>${curve}<div class="ds-track" aria-hidden="true"><i class="ds-dot" style="animation-duration:${dots}ms;animation-timing-function:${esc(e)}"></i></div><code class="ds-code-line">${esc(e)}</code></div>`;
  }).join('')}</div>` : empty('No easing curves were found in this snapshot.');
  return `<h1 class="ds-h1">Motion</h1>${section('Durations', dur)}${section('Easing curves', easHtml, 'Each dot runs on its curve. Animation pauses if your system asks for reduced motion.')}`;
}

function components(doc) {
  const t = demoTokens(doc);
  const style = `--d-primary:${t.primary};--d-on:${t.on};--d-bg:${t.bg};--d-text:${t.text};--d-surface:${t.surface};--d-radius:${px(t.radius)};--d-card-radius:${px(t.cardRadius)};--d-input-radius:${px(t.inputRadius)};--d-border:${t.border};--d-shadow:${esc(t.shadow)};--d-font:${esc(stack(t.font))}`;
  const states = (label, cls, extra = '') => `<div class="ds-state"><span class="ds-muted">${label}</span>${cls}</div>${extra}`;
  const btn = (kind, st, label = 'Button') => `<button type="button" class="d-btn d-${kind}${st ? ` is-${st}` : ''}"${st === 'disabled' ? ' disabled' : ''} tabindex="-1">${label}</button>`;
  const inp = (st, label) => `<input class="d-input${st ? ` is-${st}` : ''}" value="${esc(label)}" aria-label="${esc(label)} example" readonly tabindex="-1"${st === 'disabled' ? ' disabled' : ''}>`;
  const ST = [['Default', ''], ['Hover', 'hover'], ['Focus', 'focus'], ['Disabled', 'disabled']];
  const demo = `<div class="ds-demo" style="${style}">
    <h3>Buttons</h3>
    ${['primary', 'secondary', 'ghost'].map((k) => `<div class="ds-states">${ST.map(([l, s]) => states(`${k} &middot; ${l}`, btn(k, s))).join('')}</div>`).join('')}
    <h3>Inputs</h3>
    <div class="ds-states">${[['Default', '', 'Placeholder text'], ['Hover', 'hover', 'Hovered'], ['Focus', 'focus', 'Focused'], ['Error', 'error', 'Invalid value'], ['Disabled', 'disabled', 'Disabled']].map(([l, s, v]) => states(l, inp(s, v))).join('')}</div>
    <h3>Card</h3>
    <div class="ds-states"><div class="d-card"><strong>Card title</strong><p>Cards use the surface colour, the card radius and the first shadow found on the site.</p>${btn('primary', '', 'Action')}</div><div class="d-card d-raised"><strong>Raised card</strong><p>The same card with a stronger outline.</p>${btn('secondary', '', 'Action')}</div></div>
    <h3>Badge</h3>
    <div class="ds-states"><span class="d-badge">New</span><span class="d-badge d-badge-solid">Primary</span></div>
  </div>`;
  const counts = Object.entries(doc.components || {}).sort((a, b) => b[1] - a[1]);
  const inv = counts.length ? `<div class="ds-table-wrap"><table class="ds-table"><thead><tr><th scope="col">Component</th><th scope="col">Instances found</th><th scope="col">Corner radius</th></tr></thead><tbody>${counts.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td><td>${doc.componentStyles?.[k] ? esc(px(doc.componentStyles[k].radius)) : '<span class="ds-muted">n/a</span>'}</td></tr>`).join('')}</tbody></table></div>` : empty('No component counts were found in this snapshot.');
  return `<h1 class="ds-h1">Components</h1>${section('Built from the tokens', demo, 'These are drawn from this system&rsquo;s own colours, radii, shadow and font, not copied from the site. Hover and focus are shown as fixed states.')}${section('Inventory', inv, 'What the extraction counted on the page.')}`;
}

function icons(doc) {
  const list = doc.icons || [];
  return `<h1 class="ds-h1">Icons</h1>${section('Icon set', `<div class="ds-icons">${list.map((i, k) => `<figure class="ds-icon" title="${esc(i.style)}">${i.svg}<figcaption>${k + 1}</figcaption></figure>`).join('')}</div>`, doc.iconLibrary ? `Looks like <strong>${esc(doc.iconLibrary)}</strong>. ${list.length} icons found.` : `${list.length} icons found.`)}`;
}

function voice(doc) {
  const v = doc.voice || {};
  const chips = (a) => a?.length ? `<ul class="ds-chips">${a.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : empty('Nothing found.');
  return `<h1 class="ds-h1">Voice</h1>${section('Tone', `<p class="ds-big">${esc(v.tone || 'neutral')}</p>`, 'The overall register of the copy.')}${section('Calls to action', chips(v.ctaVerbs), 'Verbs the buttons lead with.')}${section('Button patterns', chips(v.buttonPatterns))}${section('Headlines', v.sampleHeadings?.length ? `<ul class="ds-quotes">${v.sampleHeadings.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : empty('Nothing found.'))}`;
}

function changelog(doc, ctx) {
  const list = (ctx.changes || []).filter((c) => c.change);
  const date = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  const items = list.map((c) => `<li class="ds-log"><div class="ds-log-h"><span class="ds-badge ds-sev-${esc(c.change.severity || 'patch')}">${esc(c.change.severity || 'patch')}</span><strong>${esc(c.change.headline || 'Design change')}</strong></div><p class="ds-muted">Version ${esc(c.n)} &middot; ${esc(date(c.created_at))}</p>${(c.change.sentences || []).length ? `<ul>${c.change.sentences.slice(0, 8).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${ctx.versionHref ? `<p><a href="${esc(ctx.versionHref(c.n))}">View the system as of version ${esc(c.n)}</a></p>` : ''}</li>`).join('');
  return `<h1 class="ds-h1">Changelog</h1>${section('Confirmed changes', items ? `<ul class="ds-logs">${items}</ul>` : empty('No confirmed changes yet.'), 'Added automatically when a monitor confirms a change on the site.')}`;
}

function downloads(doc, ctx) {
  const available = ctx.files ? new Set(ctx.files) : null;
  const rows = DOWNLOADS.filter((d) => !available || available.has(d.name)).map((d) => `<li class="ds-dl"><div><strong>${esc(d.label)}</strong><span class="ds-muted">${esc(d.note)}</span><code>${esc(d.name)}</code></div><a class="ds-btn ds-btn-quiet" href="${esc(ctx.fileHref(d.name))}" data-download="${esc(d.name)}" download="${esc(d.name.split('/').pop())}">Download</a></li>`).join('');
  return `<h1 class="ds-h1">Downloads</h1>${section('Tokens in every format', `<ul class="ds-dls">${rows}</ul>`, 'The same tokens as you see on these pages, ready to drop into a project.')}`;
}

const RENDER = { overview, colors, typography, spacing, shape, motion, components, icons, voice, changelog, downloads };

function hostOnly(u) {
  try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return String(u).slice(0, 60); }
}
export function safeHref(u) {
  return /^https?:\/\//i.test(String(u)) ? String(u) : '#';
}

// ---- search ----------------------------------------------------------------

// Entries for the search box: { p: page id, t: what it is, h: heading }.
export function searchIndex(doc, pages) {
  const have = new Set(pages.map((p) => p.id));
  const out = [];
  const add = (p, h, t) => { if (have.has(p)) out.push({ p, h: String(h), t: `${h} ${t || ''}`.toLowerCase() }); };
  for (const p of pages) add(p.id, p.label, PAGE_BLURB[p.id]);
  for (const r of colorRoles(doc)) add('colors', `${r.label} ${r.hex}`, 'colour color role');
  for (const c of doc.colors || []) add('colors', c.hex, 'colour color palette');
  for (const f of doc.fonts || []) add('typography', f.family, 'font family typeface');
  for (const s of typeScale(doc)) add('typography', `${s.name} ${px(s.px)}`, 'type size scale');
  (doc.spacing?.scale || []).forEach((v, i) => add('spacing', `space-${i + 1} ${px(v)}`, 'spacing'));
  radiusScale(doc).forEach((r) => add('shape', `radius ${r.name} ${px(r.px)}`, 'corner radius'));
  (doc.shadows || []).forEach((_, i) => add('shape', `shadow-${i + 1}`, 'shadow elevation'));
  (doc.motion?.easings || []).forEach((e, i) => add('motion', `ease-${i + 1}`, e));
  (doc.motion?.durations || []).forEach((v) => add('motion', `${v}ms`, 'duration'));
  Object.keys(doc.components || {}).forEach((k) => add('components', k, 'component'));
  for (const v of doc.voice?.ctaVerbs || []) add('voice', v, 'verb call to action');
  for (const [name] of Object.entries(doc.tokens || {}).slice(0, 200)) add('downloads', name, 'token');
  return out.slice(0, 600);
}

// ---- the whole page ----------------------------------------------------------

// ctx: {
//   site: { title }, brand, page: id, version: { n, created_at },
//   versions: [{ n, created_at }] (hosted picker), picked: bool,
//   href(pageId), fileHref(name), versionHref(n)?, changes: [{ n, created_at, change }],
//   files?: names, mode: 'hosted' | 'export'
// }
export function renderApp(doc, ctx0) {
  const brand = normalizeBrand(ctx0.brand);
  const pages = availablePages(doc, { changes: (ctx0.changes || []).filter((c) => c.change).length });
  const page = pages.some((p) => p.id === ctx0.page) ? ctx0.page : 'overview';
  const ctx = { ...ctx0, brand, pages, page };
  const name = brand.brand_name || ctx.site.title;
  const nav = `<nav class="ds-nav" aria-label="Documentation">${pages.map((p) => `<a href="${esc(ctx.href(p.id))}"${p.id === page ? ' aria-current="page"' : ''}>${esc(p.label)}</a>`).join('')}</nav>`;
  const versions = (ctx.versions || []);
  const picker = versions.length > 1 ? `<label class="ds-picker"><span class="ds-sr">View as of</span><select data-ds-version aria-label="View as of">${versions.map((v) => `<option value="${esc(v.n)}"${v.n === ctx.version?.n ? ' selected' : ''}>v${esc(v.n)} &middot; ${esc(new Date(v.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }))}${v.n === versions[0].n ? ' (current)' : ''}</option>`).join('')}</select></label>` : '';
  const banner = ctx.picked ? `<p class="ds-banner" role="status">You are viewing an earlier version (v${esc(ctx.version?.n)}). <a href="${esc(ctx.href(page, { current: true }))}">Back to the current version</a></p>` : '';
  const index = JSON.stringify(searchIndex(doc, pages).map((e) => ({ ...e, u: ctx.href(e.p) }))).replace(/</g, '\\u003c');
  const main = (RENDER[page] || overview)(doc, ctx);
  const html = `<a class="ds-skip" href="#ds-main">Skip to content</a>
<header class="ds-top"><div class="ds-top-in">
  <a class="ds-brand" href="${esc(ctx.href('overview'))}"><span class="ds-mark" aria-hidden="true"></span><span><strong>${esc(name)}</strong>${brand.tagline ? `<small>${esc(brand.tagline)}</small>` : ''}</span></a>
  <div class="ds-tools">
    <div class="ds-search"><label class="ds-sr" for="ds-q">Search the documentation</label><input id="ds-q" type="search" placeholder="Search colours, tokens, components" autocomplete="off" data-ds-search><ul class="ds-results" id="ds-results" role="listbox" hidden></ul></div>
    ${picker}
    <button type="button" class="ds-icon-btn" data-ds-theme aria-label="Switch between light and dark"><span aria-hidden="true">&#9680;</span></button>
  </div>
</div></header>
<div class="ds-shell"><aside class="ds-side">${nav}</aside><main id="ds-main" class="ds-main" tabindex="-1">${banner}${main}</main></div>
<footer class="ds-foot"><p>${esc(brand.footer || `${name} design system`)}${ctx.version ? ` &middot; version ${esc(ctx.version.n)}` : ''}${doc.capturedAt ? ` &middot; read ${esc(new Date(doc.capturedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }))}` : ''}</p><p class="ds-muted">Made with <a href="https://designlang.app" rel="noopener">designlang</a></p></footer>
<script type="application/json" id="ds-search-data">${index}</script>`;
  return { html, page, pages, title: `${PAGES.find((p) => p.id === page)?.label || 'Overview'} · ${name}` };
}
