// The kit-mode render: a page of shadcn-style components (nav, buttons,
// inputs, cards, badges) styled only by the repo's theme values, before and
// after the re-theme. It is built the way Verified Clone builds its preview
// documents: plain HTML and CSS, the kit's CSP, no script, nothing fetched,
// and every value checked by pattern before it reaches the style sheet.
//
// The values are read back from the repo's theme files (the originals and
// the rewritten ones), so the "after" render shows what the PR writes, not
// what the planner meant to write.

import { PREVIEW_CSP } from '../kit/preview.js';
import { currentColors, SHADCN_MAP, roleFromName, themeDecls } from '../../../src/retheme/index.js';
import { refineRole } from '../../../src/retheme/roles.js';
import { luminance, toHex } from '../../../src/retheme/color.js';
import { literals } from '../../../src/retheme/jsconfig.js';

const HEX = /^#[0-9a-f]{6}$/i;
const FONT = /^[A-Za-z0-9][A-Za-z0-9 _.-]{0,62}$/;

export const SHEET_DEFAULTS = {
  background: '#ffffff', foreground: '#0a0a0a', card: '#ffffff', 'card-foreground': '#0a0a0a', primary: '#171717', 'primary-foreground': '#fafafa',
  secondary: '#f5f5f5', 'secondary-foreground': '#171717', muted: '#f5f5f5', 'muted-foreground': '#737373', accent: '#f5f5f5', 'accent-foreground': '#171717',
  destructive: '#e7000b', border: '#e5e5e5', input: '#e5e5e5', ring: '#a1a1a1',
};
const DARK_DEFAULTS = {
  background: '#0a0a0a', foreground: '#fafafa', card: '#171717', 'card-foreground': '#fafafa', primary: '#e5e5e5', 'primary-foreground': '#171717',
  secondary: '#262626', 'secondary-foreground': '#fafafa', muted: '#262626', 'muted-foreground': '#a1a1a1', accent: '#262626', 'accent-foreground': '#fafafa',
  destructive: '#ff6467', border: '#2e2e2e', input: '#383838', ring: '#737373',
};

/** { light, dark|null, radius, font } read from a repo's theme files. */
export function sheetTheme(files, stack, { font = null } = {}) {
  const light = {};
  const dark = {};
  const put = (target, name, hex) => {
    const bare = name.replace(/^--(color-)?/, '').replace(/^colors\./, '').replace(/\./g, '-');
    let role = SHADCN_MAP[bare] && Object.hasOwn(SHEET_DEFAULTS, bare) ? bare : roleFromName(`--${bare}`);
    role = refineRole(role, hex, luminance);
    if (role === 'primary-hover' || !Object.hasOwn(SHEET_DEFAULTS, role || '')) return;
    if (!target[role]) target[role] = hex;
  };
  for (const c of currentColors(files, stack)) put(light, c.name, c.hex);
  let hasDark = false;
  let radius = null;
  for (const t of stack.themeCss || []) {
    for (const d of themeDecls(files.get(t.path) || '')) {
      if (d.name === '--radius' && radius == null) radius = toPx(d.value);
      if (d.scope !== 'dark') continue;
      const hex = hexOf(d.value);
      if (hex) { put(dark, d.name, hex); hasDark = true; }
    }
  }
  if (radius == null && stack.tailwind === 3 && stack.tailwindConfig) {
    const r = literals(files.get(stack.tailwindConfig) || '').find((l) => l.path.includes('borderRadius') && /^(lg|xl|md|DEFAULT)$/.test(l.path[l.path.length - 1]));
    if (r) radius = toPx(r.value);
  }
  // Without background tokens, the page is the browser's white.
  return {
    light: { ...SHEET_DEFAULTS, ...light },
    dark: hasDark ? { ...DARK_DEFAULTS, ...dark } : null,
    radius: radius ?? 8,
    font: font && FONT.test(font) ? font : beforeFont(files, stack),
  };
}

const hexOf = (v) => toHex(v);

function toPx(v) {
  const m = /^(-?[\d.]+)(px|rem)$/.exec(String(v).trim());
  if (!m) return null;
  return Math.round(parseFloat(m[1]) * (m[2] === 'rem' ? 16 : 1) * 10) / 10;
}

/** The family the repo asks for today, by name. */
export function beforeFont(files, stack) {
  if (stack.nextFontLayout) {
    const m = /import\s*\{([^}]*)\}\s*from\s*["']next\/font\/google["']/.exec(files.get(stack.nextFontLayout) || '');
    const first = m?.[1].split(',').map((x) => x.trim().split(/\s+as\s+/)[0]).find((x) => x && !/mono/i.test(x));
    if (first) return first.replace(/_/g, ' ');
  }
  for (const t of stack.themeCss || []) {
    const d = themeDecls(files.get(t.path) || '').find((x) => /^--font-(sans|body|base)$/.test(x.name) && !/var\(/.test(x.value));
    if (d) return d.value.split(',')[0].trim().replace(/^["']|["']$/g, '');
  }
  if (stack.tailwindConfig) {
    const l = literals(files.get(stack.tailwindConfig) || '').find((x) => x.path.includes('fontFamily') && x.path[x.path.length - 1] === '0');
    if (l) return l.value;
  }
  return 'system-ui';
}

const vars = (v) => Object.entries(v).filter(([k, x]) => /^[a-z-]+$/.test(k) && HEX.test(x)).map(([k, x]) => `--${k}:${x}`).join(';');

/** A full, script-free document of sample components. */
export function sheetDoc({ values, radius, font, title = 'Projects' }) {
  const r = Math.max(0, Math.min(40, Number(radius) || 0));
  const f = FONT.test(font || '') ? `"${font}", ui-sans-serif, system-ui, sans-serif` : 'ui-sans-serif, system-ui, sans-serif';
  const css = `:root{${vars(values)};--radius:${r}px}
*{box-sizing:border-box}html,body{margin:0;background:var(--background);color:var(--foreground);font-family:${f};font-size:14px;line-height:1.45}
.nav{display:flex;align-items:center;justify-content:space-between;padding:14px 28px;border-bottom:1px solid var(--border)}
.brand{font-weight:600;font-size:15px}.links{display:flex;gap:20px;color:var(--muted-foreground)}
main{padding:28px;display:flex;flex-direction:column;gap:22px;max-width:1100px}
h1{margin:0;font-size:28px;font-weight:600;letter-spacing:-0.01em}.lead{margin:4px 0 0;color:var(--muted-foreground)}
.row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.button{display:inline-flex;align-items:center;justify-content:center;height:36px;padding:0 16px;border-radius:calc(var(--radius) - 2px);font:inherit;font-weight:500;border:1px solid transparent;background:var(--primary);color:var(--primary-foreground)}
.button.outline{background:var(--background);color:var(--foreground);border-color:var(--border)}
.button.secondary{background:var(--secondary);color:var(--secondary-foreground)}
.button.ghost{background:transparent;color:var(--foreground)}.button.sm{height:30px;padding:0 10px}
.button.destructive{background:var(--destructive);color:#fff}
.input{height:36px;padding:0 12px;width:260px;border-radius:calc(var(--radius) - 2px);border:1px solid var(--input);background:transparent;color:var(--foreground);font:inherit}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
.card{background:var(--card);color:var(--card-foreground);border:1px solid var(--border);border-radius:calc(var(--radius) + 4px);padding:18px;display:flex;flex-direction:column;gap:14px}
.card h3{margin:0;font-size:15px;font-weight:600}.card p{margin:2px 0 0;color:var(--muted-foreground);font-size:13px}
.badge{display:inline-flex;align-items:center;height:22px;padding:0 8px;border-radius:calc(var(--radius) - 2px);background:var(--secondary);color:var(--secondary-foreground);font-size:12px;font-weight:500}
.badge.primary{background:var(--primary);color:var(--primary-foreground)}
.spread{display:flex;justify-content:space-between;align-items:center}
.muted{background:var(--muted);border-radius:calc(var(--radius) + 4px);padding:16px;color:var(--muted-foreground)}`;
  const card = (name, status, when) => `<div class="card" data-slot="card"><div><h3>${name}</h3><p>Updated ${when}</p></div><div class="spread"><span class="badge">${status}</span><button class="button ghost sm" data-slot="button">Open</button></div></div>`;
  const body = `<div class="nav"><span class="brand">Acme</span><span class="links"><span>Projects</span><span>Pricing</span><span>Settings</span></span><button class="button sm" data-slot="button">New project</button></div>
<main><div><span class="badge primary">Preview</span><h1>${title}</h1><p class="lead">Everything your team is shipping this quarter.</p></div>
<div class="row"><input class="input" data-slot="input" placeholder="Search projects"><button class="button outline" data-slot="button">Filter</button><button class="button secondary" data-slot="button">Export</button><button class="button" data-slot="button">Create</button></div>
<div class="grid">${card('Website redesign', 'In progress', '2 hours ago')}${card('Mobile onboarding', 'Review', 'yesterday')}${card('Billing migration', 'Planned', '3 days ago')}</div>
<div class="muted">Danger zone <button class="button destructive sm" data-slot="button">Delete workspace</button></div></main>`;
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${PREVIEW_CSP}"><style>${css}</style></head><body>${body}</body></html>`;
}
