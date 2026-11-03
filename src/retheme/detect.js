// What a repo is built with, and where its theme lives.
//
//   detectStack(files) -> stack
//
// `files` is a Map of path -> text (see files.js). Pure: reads the text only,
// runs nothing. The result names the theme surfaces a re-theme can rewrite
// (shadcn variables, Tailwind v4 @theme, Tailwind v3 config, plain CSS
// variables, a MUI theme) and the ones it reports but leaves alone.

import { parseBlocks, scopeOf } from './css.js';

const CONFIG_NAMES = ['tailwind.config.ts', 'tailwind.config.js', 'tailwind.config.mjs', 'tailwind.config.cjs'];
const SHADCN_CORE = ['--background', '--foreground', '--primary', '--primary-foreground', '--border', '--ring'];

function readJson(text) {
  try { return JSON.parse(text); } catch { return null; }
}

function major(range) {
  const m = /(\d+)/.exec(String(range || ''));
  return m ? Number(m[1]) : null;
}

const cssPaths = (files) => [...files.keys()].filter((p) => /\.(css|scss|pcss)$/i.test(p));

/** The repo's root package.json, or the nearest one in an apps/ or packages/ folder. */
function rootPackage(files) {
  if (files.has('package.json')) return { dir: '', pkg: readJson(files.get('package.json')) };
  const nested = [...files.keys()].filter((p) => /^(apps|packages)\/[^/]+\/package\.json$/.test(p)).sort();
  for (const p of nested) {
    const pkg = readJson(files.get(p));
    const deps = { ...pkg?.dependencies, ...pkg?.devDependencies };
    if (deps.next || deps.vite) return { dir: p.slice(0, -'package.json'.length), pkg };
  }
  return { dir: '', pkg: null };
}

export function detectStack(files) {
  const { dir, pkg } = rootPackage(files);
  const deps = { ...(pkg?.dependencies || {}), ...(pkg?.devDependencies || {}) };
  const has = (p) => files.has(`${dir}${p}`) || files.has(p);

  const framework = deps.next ? 'next' : deps.vite ? 'vite' : (has('index.html') ? 'static' : 'unknown');
  const pm = has('pnpm-lock.yaml') ? 'pnpm' : has('yarn.lock') ? 'yarn' : has('package-lock.json') ? 'npm' : (pkg ? 'npm' : null);

  // Tailwind: the dependency version first, the CSS entry second.
  let tailwind = major(deps.tailwindcss);
  const css = cssPaths(files);
  const v4Entry = css.find((p) => /@import\s+["']tailwindcss["']/.test(files.get(p)));
  const v3Entry = css.find((p) => /@tailwind\s+(base|components|utilities)/.test(files.get(p)));
  if (!tailwind && v4Entry) tailwind = 4;
  if (!tailwind && v3Entry) tailwind = 3;
  if (tailwind && tailwind < 3) tailwind = 3;
  const tailwindConfig = CONFIG_NAMES.map((n) => `${dir}${n}`).find((p) => files.has(p)) || null;

  // shadcn/ui
  const componentsJson = has('components.json') ? readJson(files.get(`${dir}components.json`) ?? files.get('components.json')) : null;
  let shadcn = null;
  const themeCss = [];
  for (const p of css) {
    const blocks = parseBlocks(files.get(p));
    const names = new Set();
    let scopes = new Set();
    for (const b of blocks) {
      const scope = scopeOf(b, blocks);
      if (!scope) continue;
      for (const d of b.decls) if (d.name.startsWith('--')) { names.add(d.name); scopes.add(scope); }
    }
    if (names.size) themeCss.push({ path: p, vars: names.size, scopes: [...scopes], shadcn: SHADCN_CORE.filter((n) => names.has(n)).length >= 4 });
  }
  const shadcnCss = (componentsJson?.tailwind?.css && files.has(`${dir}${componentsJson.tailwind.css}`) ? `${dir}${componentsJson.tailwind.css}` : null)
    || themeCss.find((t) => t.shadcn)?.path || null;
  if (componentsJson || themeCss.some((t) => t.shadcn)) {
    const uiAlias = String(componentsJson?.aliases?.ui || componentsJson?.aliases?.components || '@/components/ui').replace(/^[@~]\//, '');
    const uiDir = uiAlias.endsWith('/ui') ? uiAlias : `${uiAlias}/ui`;
    const uiFiles = [...files.keys()].filter((p) => new RegExp(`(^|/)${escapeRe(uiDir)}/[a-z-]+\\.(tsx|jsx)$`).test(p) || /(^|\/)(src\/)?components\/ui\/[a-z-]+\.(tsx|jsx)$/.test(p));
    shadcn = {
      config: componentsJson ? `${dir}components.json` : null,
      style: componentsJson?.style || null,
      css: shadcnCss,
      cssVariables: componentsJson?.tailwind?.cssVariables !== false,
      components: [...new Set(uiFiles)].sort(),
    };
  }

  const cssModules = [...files.keys()].filter((p) => /\.module\.(css|scss)$/.test(p));
  const styled = deps['styled-components'] ? 'styled-components' : deps['@emotion/styled'] ? 'emotion' : null;
  const mui = deps['@mui/material'] ? (findFile(files, (p, t) => /\.(t|j)sx?$/.test(p) && /createTheme\s*\(/.test(t)) || 'unknown') : null;

  // next/font in a layout
  const layout = findFile(files, (p, t) => /(^|\/)(src\/)?app\/layout\.(t|j)sx?$/.test(p) && /from\s+["']next\/font\/(google|local)["']/.test(t))
    || findFile(files, (p, t) => /(^|\/)(src\/)?pages\/_app\.(t|j)sx?$/.test(p) && /from\s+["']next\/font\/(google|local)["']/.test(t));

  const surfaces = [];
  if (shadcn?.css) surfaces.push({ kind: 'shadcn-vars', path: shadcn.css });
  if (tailwind === 4) {
    for (const p of css) if (/@theme\b/.test(files.get(p))) surfaces.push({ kind: 'tailwind-v4-theme', path: p });
  }
  if (tailwind === 3 && tailwindConfig) surfaces.push({ kind: 'tailwind-v3-config', path: tailwindConfig });
  for (const t of themeCss) if (!t.shadcn || t.path !== shadcn?.css) surfaces.push({ kind: 'css-vars', path: t.path });
  if (mui && mui !== 'unknown') surfaces.push({ kind: 'mui-theme', path: mui });

  const unsupported = [];
  if (styled) unsupported.push({ kind: styled, why: `${styled} theme objects are not rewritten yet; their colours are left as they are.` });
  if (mui === 'unknown') unsupported.push({ kind: 'mui', why: 'MUI is installed but no createTheme() call was found.' });
  if (cssModules.length && !surfaces.length) unsupported.push({ kind: 'css-modules', why: 'CSS Modules without shared variables have no theme surface to rewrite.' });

  const styling = shadcn ? 'shadcn' : tailwind ? `tailwind-v${tailwind}` : mui ? 'mui' : styled || (cssModules.length ? 'css-modules' : (themeCss.length ? 'css-vars' : 'plain-css'));

  return {
    root: dir,
    framework,
    pm,
    packageName: typeof pkg?.name === 'string' ? pkg.name.slice(0, 80) : null,
    scripts: pkg?.scripts && typeof pkg.scripts === 'object' ? Object.fromEntries(Object.entries(pkg.scripts).filter(([k]) => ['dev', 'build', 'start', 'preview'].includes(k)).map(([k, v]) => [k, String(v).slice(0, 200)])) : {},
    tailwind: tailwind || null,
    tailwindConfig,
    cssEntry: v4Entry || v3Entry || css.find((p) => /(^|\/)(index|main|globals|app|styles?)\.css$/.test(p)) || null,
    shadcn,
    themeCss,
    cssModules: cssModules.length,
    styled,
    mui,
    nextFontLayout: layout,
    styling,
    surfaces,
    unsupported,
    deps: Object.fromEntries(['next', 'react', 'vite', 'tailwindcss', '@mui/material', 'styled-components', 'class-variance-authority'].filter((k) => deps[k]).map((k) => [k, String(deps[k]).slice(0, 40)])),
  };
}

function findFile(files, test) {
  for (const [p, t] of files) if (test(p, t)) return p;
  return null;
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Next app-router (or pages) routes worth rendering: static ones, shortest first. */
export function keyRoutes(files, stack, max = 5) {
  const routes = new Set();
  if (stack.framework === 'next') {
    for (const p of files.keys()) {
      let m = /^(?:.*\/)?(?:src\/)?app\/(.*?)page\.(t|j)sx?$/.exec(p);
      if (m && !p.includes('node_modules')) {
        const segs = m[1].split('/').filter(Boolean).filter((s) => !/^\(.*\)$/.test(s) && !s.startsWith('@'));
        if (segs.some((s) => s.startsWith('[') || s.startsWith('_'))) continue;
        routes.add(`/${segs.join('/')}`);
        continue;
      }
      m = /^(?:.*\/)?(?:src\/)?pages\/(.*)\.(t|j)sx?$/.exec(p);
      if (m && !/^(_app|_document|_error|api\/)/.test(m[1]) && !m[1].includes('[')) {
        routes.add(m[1] === 'index' ? '/' : `/${m[1].replace(/\/index$/, '')}`);
      }
    }
  } else if (stack.framework === 'static') {
    for (const p of files.keys()) if (/^[^/]+\.html$/.test(p)) routes.add(p === 'index.html' ? '/' : `/${p}`);
  } else {
    routes.add('/');
  }
  return [...routes].sort((a, b) => (a === '/' ? -1 : b === '/' ? 1 : a.split('/').length - b.split('/').length || a.localeCompare(b))).slice(0, max);
}
