// Pure helpers for the /retheme page: the preview's CSS variables, progress
// lines and score tones. The preview values come from the API (hex by regex
// there) and are checked again here before they reach a style attribute.

const HEX = /^#[0-9a-f]{6}$/i;
const VAR = /^[a-z][a-z0-9-]{0,40}$/;
const FONT = /^[A-Za-z0-9][A-Za-z0-9 _.-]{0,62}$/;

/** { '--background': '#...', ... } for a style attribute. */
export function previewStyle(values, { radius = 8, font = null } = {}) {
  const out = {};
  for (const [k, v] of Object.entries(values || {})) if (VAR.test(k) && HEX.test(String(v))) out[`--rt-${k}`] = v;
  out['--rt-radius'] = `${Math.max(0, Math.min(40, Number(radius) || 0))}px`;
  if (font && FONT.test(font)) out['--rt-font'] = `"${font}", ui-sans-serif, system-ui, sans-serif`;
  return out;
}

/** A Google Fonts stylesheet URL is the only kind the preview loads. */
export const safeFontCss = (url) => (typeof url === 'string' && /^https:\/\/fonts\.googleapis\.com\/css2\?family=[A-Za-z0-9+:@.;,_&=-]+$/.test(url) ? url : null);

const VERIFY_STEP = {
  install: 'Installing dependencies in the sandbox',
  build_before: 'Building your app as it is now',
  render_before: 'Rendering your routes, before',
  build_after: 'Building it with the new theme',
  render_after: 'Rendering your routes, after',
};

/** One line of progress for an event, or null. */
export function stageText(ev) {
  if (ev.type === 'stage') return ev.text;
  if (ev.type !== 'progress') return null;
  if (ev.stage === 'read') return `Read ${ev.files} file${ev.files === 1 ? '' : 's'} on ${ev.base}${ev.skipped ? `, skipped ${ev.skipped} link${ev.skipped === 1 ? '' : 's'} or unsafe name${ev.skipped === 1 ? '' : 's'}` : ''}`;
  if (ev.stage === 'plan') {
    const n = ev.commits?.length || 0;
    return `${ev.stack?.framework || 'App'} with ${ev.stack?.styling || 'CSS'}: ${n} commit${n === 1 ? '' : 's'} planned${ev.mapped ? `, ${ev.mapped} custom token${ev.mapped === 1 ? '' : 's'} mapped by the model` : ''}`;
  }
  if (ev.stage === 'verify') {
    if (ev.step) return VERIFY_STEP[ev.step] || null;
    if (ev.fallback) return 'Your app could not be run here, so sample components are rendered with your theme files instead';
    if (ev.mode) return `Rendered ${ev.routes?.length || 0} view${ev.routes?.length === 1 ? '' : 's'} (${MODE_LABEL[ev.mode] || ev.mode})`;
  }
  return null;
}

export const MODE_LABEL = { app: 'your app, built in a sandbox', static: 'your static site', kit: 'sample components with your tokens' };

export function scoreTone(n) {
  if (n == null) return 'none';
  if (n >= 85) return 'good';
  if (n >= 65) return 'mid';
  return 'low';
}

export const looksLikeUrl = (v) => /^(https?:\/\/)?[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(String(v || '').trim());
