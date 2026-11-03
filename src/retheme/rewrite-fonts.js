// Font rewrites: next/font calls in a Next layout, font stacks in CSS
// (@theme --font-*, a stylesheet's --font-* variables, body font-family) and
// fontFamily in a Tailwind v3 config.
//
// The fonts themselves come from a resolver (see fontPlan below). The hosted
// run resolves through the Google Fonts catalogue in website/lib/fonts (the
// source font when it is free, else the closest free family, with size-adjust
// fallback CSS); the free CLI keeps the site's family names as they are.

import { parseBlocks, scopeOf, applyEdits } from './css.js';
import { fontFamilies } from './rewrite-tw3.js';

const SAFE = /^[A-Za-z0-9][A-Za-z0-9 _.-]{0,62}$/;
const GENERIC = { sans: 'ui-sans-serif, system-ui, sans-serif', heading: 'ui-sans-serif, system-ui, sans-serif', mono: 'ui-monospace, SFMono-Regular, Menlo, monospace', serif: 'ui-serif, Georgia, serif' };

/** A resolver that keeps the site's family names and adds a system fallback. */
export function basicFontResolver(name, role) {
  if (!name || !SAFE.test(name)) return null;
  return { source: name, family: name, same: true, google: null, stack: `"${name}", ${GENERIC[role] || GENERIC.sans}`, fallbackCss: null, note: 'Font licences and free alternatives are checked in the hosted re-theme.' };
}

/** { sans, heading, mono } font choices for a theme. */
export function fontPlan(theme, resolve = basicFontResolver) {
  const out = {};
  for (const role of ['sans', 'heading', 'mono']) {
    const name = theme.fonts?.[role];
    if (!name) continue;
    const r = resolve(name, role);
    if (r && SAFE.test(r.family)) out[role] = r;
  }
  if (out.heading && out.sans && out.heading.family === out.sans.family) delete out.heading;
  return out;
}

const roleOfVar = (name) => {
  const n = name.toLowerCase();
  if (/mono|code/.test(n)) return 'mono';
  if (/heading|display|title|serif-display/.test(n)) return 'heading';
  if (/sans|body|base|text|default|font$/.test(n) || n === '--font') return 'sans';
  return null;
};

// ---- next/font --------------------------------------------------------------

const IMPORT_RE = /import\s*\{([^}]*)\}\s*from\s*(["'])next\/font\/google\2\s*;?/;

/**
 * rewriteNextFont(text, plan) -> { after, changes, notes }
 * Swaps the Google families a layout loads for the planned ones. Variable
 * names, CSS variable names and className usage stay as they are, so nothing
 * else in the app has to change.
 */
export function rewriteNextFont(text, plan) {
  const notes = [];
  const changes = [];
  const m = IMPORT_RE.exec(text);
  if (!m) {
    if (/from\s+["']next\/font\/local["']/.test(text)) notes.push('The layout loads its fonts with next/font/local, which points at font files in the repo; they were left alone.');
    return { after: text, changes, notes };
  }
  const specs = m[1].split(',').map((x) => x.trim()).filter(Boolean).map((x) => {
    const [imported, local] = x.split(/\s+as\s+/);
    return { imported: imported.trim(), local: (local || imported).trim() };
  });
  const edits = [];
  const replaced = new Map();   // local name -> new import name
  const counts = new Map();     // local name -> calls replaced
  for (const sp of specs) {
    // const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] })
    const call = new RegExp(`(const|let|var)\\s+([A-Za-z_$][\\w$]*)\\s*=\\s*${sp.local}\\s*\\(\\s*\\{([\\s\\S]*?)\\}\\s*\\)`, 'g');
    let c;
    while ((c = call.exec(text))) {
      const opts = c[3];
      const variable = /variable\s*:\s*["']([^"']+)["']/.exec(opts)?.[1] || '';
      const role = /mono|code/i.test(`${sp.imported} ${variable}`) ? 'mono' : /heading|display|serif/i.test(variable) ? 'heading' : 'sans';
      const target = plan[role] || (role === 'heading' ? plan.sans : null);
      if (!target?.google?.importName) {
        if (target) notes.push(`${sp.imported.replace(/_/g, ' ')} was kept: ${target.family} is not on Google Fonts, so next/font/google cannot load it.`);
        continue;
      }
      const newName = target.google.importName;
      if (newName === sp.imported) continue;
      const callStart = c.index + c[0].indexOf(sp.local, c[0].indexOf('=') + 1);
      edits.push({ start: callStart, end: callStart + sp.local.length, text: newName });
      // A static (non-variable) family needs its weights listed.
      if (!target.google.variable && target.google.weights?.length && !/\bweight\s*:/.test(opts)) {
        const braceAt = c.index + c[0].indexOf('{', c[0].indexOf(sp.local)) + 1;
        const indent = /\n(\s+)\S/.exec(opts)?.[1];
        const w = `weight: [${target.google.weights.map((x) => `"${x}"`).join(', ')}],`;
        edits.push({ start: braceAt, end: braceAt, text: indent ? `\n${indent}${w}` : ` ${w}` });
      }
      replaced.set(sp.local, newName);
      counts.set(sp.local, (counts.get(sp.local) || 0) + 1);
      changes.push({ name: c[2], from: sp.imported.replace(/_/g, ' '), to: target.family, variable });
    }
  }
  if (!replaced.size) return { after: text, changes, notes };
  // The import list: drop names no longer used, add the new ones.
  const keep = specs.filter((sp) => {
    if (!replaced.has(sp.local)) return true;
    const calls = (text.match(new RegExp(`\\b${sp.local}\\s*\\(`, 'g')) || []).length;
    return calls > (counts.get(sp.local) || 0);
  });
  const names = [...new Set([...keep.map((sp) => (sp.local === sp.imported ? sp.imported : `${sp.imported} as ${sp.local}`)), ...replaced.values()])];
  const importStart = m.index + m[0].indexOf('{') + 1;
  const importEnd = m.index + m[0].indexOf('}');
  const pad = /^\s/.test(m[1]) ? ' ' : '';
  edits.push({ start: importStart, end: importEnd, text: `${pad}${names.join(', ')}${pad}` });
  return { after: applyEdits(text, edits), changes, notes };
}

// ---- CSS --------------------------------------------------------------------

function firstFamily(value) {
  return String(value).split(',')[0].trim().replace(/^["']|["']$/g, '');
}

/**
 * rewriteCssFonts(text, plan, { loadFromGoogle }) -> { after, changes, notes }
 * loadFromGoogle: add a Google Fonts @import and the size-adjusted fallback
 * faces (for stacks that are not loaded by next/font).
 */
export function rewriteCssFonts(text, plan, { loadFromGoogle = false, nextFontVars = [] } = {}) {
  const blocks = parseBlocks(text);
  const edits = [];
  const changes = [];
  const used = new Set();
  for (const b of blocks) {
    const scope = scopeOf(b, blocks);
    const baseRule = /^(html|body|html,\s*body|:root)$/.test(b.prelude.trim());
    for (const d of b.decls) {
      let role = null;
      if (scope && /^--font(-[a-z-]+)?$/.test(d.name)) role = roleOfVar(d.name);
      else if (baseRule && d.name === 'font-family') role = 'sans';
      if (!role) continue;
      const target = plan[role];
      if (!target) continue;
      if (/var\(/.test(d.value)) continue;          // next/font or another variable sets it
      if (firstFamily(d.value).toLowerCase() === target.family.toLowerCase()) continue;
      if (/^(inherit|initial|unset)$/.test(d.value.trim())) continue;
      edits.push({ start: d.start, end: d.end, text: target.stack });
      changes.push({ name: d.name, scope: scope || b.prelude, from: firstFamily(d.value), to: target.family });
      used.add(role);
    }
  }
  let after = applyEdits(text, edits);
  const notes = [];
  if (loadFromGoogle && used.size) {
    const roles = [...used].map((r) => plan[r]).filter((t) => t?.google?.cssUrl);
    const urls = [...new Set(roles.map((t) => t.google.cssUrl))].filter((u) => !after.includes(u));
    if (urls.length) {
      const imports = urls.map((u) => `@import url("${u}");`).join('\n');
      const charset = /^@charset[^;]*;\s*/.exec(after);
      after = charset ? `${charset[0]}${imports}\n${after.slice(charset[0].length)}` : `${imports}\n${after}`;
    }
    const faces = roles.map((t) => t.fallbackCss).filter(Boolean).filter((css) => !after.includes(css.split('\n')[0]));
    if (faces.length) after = `${after.replace(/\s*$/, '\n')}\n${faces.join('\n\n')}\n`;
  }
  for (const v of nextFontVars) notes.push(`${v} is set by next/font in the layout.`);
  return { after, changes, notes };
}

/** fontFamily in a Tailwind v3 config. */
export function rewriteTw3Fonts(text, plan) {
  const edits = [];
  const changes = [];
  for (const f of fontFamilies(text)) {
    const role = f.key === 'mono' ? 'mono' : /heading|display|serif/.test(f.key) ? 'heading' : f.key === 'sans' || f.key === 'body' ? 'sans' : null;
    const target = role && plan[role];
    if (!target || /var\(/.test(f.value)) continue;
    if (f.value.toLowerCase() === target.family.toLowerCase()) continue;
    edits.push({ start: f.start, end: f.end, text: target.family });
    changes.push({ name: `fontFamily.${f.key}`, from: f.value, to: target.family });
  }
  return { after: applyEdits(text, edits), changes, notes: [] };
}

/**
 * Load fonts set outside CSS (a Tailwind v3 fontFamily): a Google Fonts
 * @import at the top of the app's CSS entry and the size-adjusted fallback
 * faces at the end. Nothing is added for families without a stylesheet URL.
 */
export function addGoogleImports(text, targets) {
  let after = String(text);
  const list = targets.filter((t) => t?.google?.cssUrl);
  const urls = [...new Set(list.map((t) => t.google.cssUrl))].filter((u) => !after.includes(u));
  if (urls.length) {
    const imports = urls.map((u) => `@import url("${u}");`).join('\n');
    const charset = /^@charset[^;]*;\s*/.exec(after);
    after = charset ? `${charset[0]}${imports}\n${after.slice(charset[0].length)}` : `${imports}\n${after}`;
  }
  const faces = list.map((t) => t.fallbackCss).filter(Boolean).filter((css) => !after.includes(css.split('\n')[0]));
  if (faces.length) after = `${after.replace(/\s*$/, '\n')}\n${faces.join('\n\n')}\n`;
  return { after, changes: urls.map((u) => ({ name: '@import', to: u })), notes: [] };
}
