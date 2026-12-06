// Builds everything the component library serves as plain files:
//
//   public/r/                 the shadcn registry (one JSON per item)
//   public/library-preview/   one static page per section, plus all.html
//   registry.json             the registry index, in shadcn's source format
//   registry/CREDITS.md       the credits, from lib/library/credits.js
//
// The site itself does not use Tailwind, so the sections cannot render inside
// its pages. Each preview is its own small page instead, shown in an iframe:
// the section is rendered to HTML here, the Tailwind compiler writes one
// stylesheet for all of them, and one script makes the interactive ones work.
// The brand is a data-theme attribute on <html>, so switching it repaints the
// same markup with no reload.
//
// Run from website/:  node scripts/build-library.mjs
// REGISTRY_URL=http://localhost:4100/r builds the pack item for a local test.

import { mkdirSync, writeFileSync, rmSync, cpSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { build } from 'esbuild';
import { buildRegistry, publicRegistry, fittedThemes, REGISTRY_URL } from '../lib/library/registry.js';
import { SECTIONS } from '../lib/library/sections.js';
import { themeCss, PACK_TOKENS, keyframesCss } from '../lib/packs/theme.js';
import { creditsMarkdown } from '../lib/library/credits.js';

const WEB = process.cwd();
const OUT_R = join(WEB, 'public/r');
const OUT_P = join(WEB, 'public/library-preview');
const TMP = join(WEB, 'node_modules/.cache/designlang-library');
const url = process.env.REGISTRY_URL || REGISTRY_URL;

// 1. Registry.
rmSync(OUT_R, { recursive: true, force: true });
mkdirSync(OUT_R, { recursive: true });
const { index } = buildRegistry({ web: WEB, url });
const pub = publicRegistry({ web: WEB, url });
for (const item of pub.items) writeFileSync(join(OUT_R, `${item.name}.json`), `${JSON.stringify(item, null, 2)}\n`);
writeFileSync(join(OUT_R, 'registry.json'), `${JSON.stringify(pub.index, null, 2)}\n`);
writeFileSync(join(WEB, 'registry.json'), `${JSON.stringify(index, null, 2)}\n`);
writeFileSync(join(WEB, 'registry/CREDITS.md'), creditsMarkdown());

// 2. Preview script and server-rendered HTML.
rmSync(OUT_P, { recursive: true, force: true });
mkdirSync(join(OUT_P, 'fonts'), { recursive: true });
mkdirSync(TMP, { recursive: true });
const shared = {
  bundle: true, jsx: 'automatic', logLevel: 'warning',
  alias: { '@/lib/utils': resolve(WEB, 'registry/lib/utils.ts') },
  define: { 'process.env.NODE_ENV': '"production"' },
};
await build({ ...shared, entryPoints: ['registry/preview/client.tsx'], outfile: join(OUT_P, 'preview.js'), format: 'iife', minify: true, target: 'es2020' });
// Inside node_modules so the bundle resolves react from this project.
const serverFile = join(TMP, 'server.mjs');
await build({ ...shared, entryPoints: ['registry/preview/server.tsx'], outfile: serverFile, format: 'esm', platform: 'node', packages: 'external' });
const { render, slugs } = await import(`${pathToFileURL(serverFile).href}?t=${Date.now()}`);

// 3. Stylesheet. The stock values under :root are shadcn/ui's neutral theme
// (MIT); each fitted brand overrides them under its own data-theme.
const FONT_FILES = [
  ['@fontsource-variable/inter/files/inter-latin-wght-normal.woff2', 'inter.woff2', "'Inter Variable'", '100 900'],
  ...[400, 500, 600, 700].map((w) => [`@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-${w}-normal.woff2`, `plex-${w}.woff2`, "'IBM Plex Sans'", String(w)]),
];
for (const [from, to] of FONT_FILES) cpSync(join(WEB, 'node_modules', from), join(OUT_P, 'fonts', to));
const fontFaces = FONT_FILES.map(([, file, family, weight]) => `@font-face { font-family: ${family}; font-style: normal; font-display: swap; font-weight: ${weight}; src: url("fonts/${file}") format("woff2"); }`).join('\n');
const COLOURS = ['background', 'foreground', 'card', 'card-foreground', 'popover', 'popover-foreground', 'primary', 'primary-foreground', 'secondary', 'secondary-foreground', 'muted', 'muted-foreground', 'accent', 'accent-foreground', 'border', 'input', 'ring'];
const css = `@import "tailwindcss" source(none);
@source "${resolve(WEB, 'registry/website-pack')}";
${fontFaces}
:root {
  --radius: 0.625rem;
  --background: oklch(1 0 0); --foreground: oklch(0.145 0 0);
  --card: oklch(1 0 0); --card-foreground: oklch(0.145 0 0);
  --popover: oklch(1 0 0); --popover-foreground: oklch(0.145 0 0);
  --primary: oklch(0.205 0 0); --primary-foreground: oklch(0.985 0 0);
  --secondary: oklch(0.97 0 0); --secondary-foreground: oklch(0.205 0 0);
  --muted: oklch(0.97 0 0); --muted-foreground: oklch(0.556 0 0);
  --accent: oklch(0.97 0 0); --accent-foreground: oklch(0.205 0 0);
  --border: oklch(0.922 0 0); --input: oklch(0.922 0 0); --ring: oklch(0.708 0 0);
}
${fittedThemes().map((t) => themeCss(t, `[data-theme="${t.key}"]`)).join('\n')}
@theme inline {
${COLOURS.map((c) => `  --color-${c}: var(--${c});`).join('\n')}
  --radius-sm: calc(var(--radius) - 4px);
  --radius-md: calc(var(--radius) - 2px);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) + 4px);
${Object.entries(PACK_TOKENS).map(([k, v]) => `  --${k}: ${v};`).join('\n')}
}
${keyframesCss()}
@layer base {
  * { border-color: var(--border); }
  html { scrollbar-gutter: stable; }
  body { background: var(--background); color: var(--foreground); }
  /* In a card on /library a short section sits in the middle of the picture. */
  html[data-thumb] { scrollbar-gutter: auto; overflow: hidden; }
  html[data-thumb] body { min-height: 100vh; display: grid; align-content: center; }
}
`;
const cssIn = join(TMP, 'preview.css');
writeFileSync(cssIn, css);
const tw = spawnSync(join(WEB, 'node_modules/.bin/tailwindcss'), ['-i', cssIn, '-o', join(OUT_P, 'preview.css'), '--minify'], { cwd: WEB, stdio: ['ignore', 'inherit', 'inherit'] });
if (tw.status !== 0) process.exit(tw.status ?? 1);

// 4. One page per section. `?static` skips the script (the small previews on
// /library only need the picture). The theme comes from the hash and from a
// message posted by the library page; the page answers each message with its
// height (and reports again whenever it changes) so the frame can fit it.
const names = Object.fromEntries(SECTIONS.map((s) => [s.slug, s.name]));
const boot = `(function(){var d=document.documentElement;function set(t){if(/^[a-z]+$/.test(t||''))d.dataset.theme=t}set(location.hash.slice(1));addEventListener('hashchange',function(){set(location.hash.slice(1))});addEventListener('message',function(e){if(e.origin===location.origin&&e.data&&e.data.dlTheme){set(e.data.dlTheme);tell()}});function tell(){if(parent!==window)parent.postMessage({dlPreview:d.dataset.slug,height:Math.ceil(document.body.getBoundingClientRect().height)},location.origin)}addEventListener('load',function(){tell();if(window.ResizeObserver)new ResizeObserver(tell).observe(document.body)});if(location.search.indexOf('static')>=0){d.dataset.thumb=''}else{var s=document.createElement('script');s.src='preview.js';s.defer=true;document.head.appendChild(s)}})();`;
for (const slug of slugs) {
  const title = slug === 'all' ? 'The whole Website pack' : names[slug];
  writeFileSync(join(OUT_P, `${slug}.html`), `<!doctype html>
<html lang="en" data-theme="none" data-slug="${slug}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${title}: preview</title>
<link rel="stylesheet" href="preview.css">
<script>${boot}</script>
</head>
<body><div id="root">${render(slug)}</div></body>
</html>
`);
}
const size = (f) => `${Math.round(readFileSync(join(OUT_P, f)).length / 1024)} KB`;
console.log(`library: ${pub.items.length} published registry items, ${slugs.length} preview pages, preview.css ${size('preview.css')}, preview.js ${size('preview.js')} (registry at ${url})`);
