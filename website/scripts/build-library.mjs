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

import { mkdirSync, writeFileSync, rmSync, cpSync, readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { build } from 'esbuild';
import { buildRegistry, publicRegistry, fittedThemes, REGISTRY_URL } from '../lib/library/registry.js';
import { ALL_ITEMS } from '../lib/library/catalog.js';
import { previewCss, FONT_FILES, bootScript, fxEntries, appEntries, livePlugin } from './library-shared.mjs';
import { FX_ITEMS } from '../lib/library/effects.js';
import { APP_ITEMS } from '../lib/library/mobile.js';
import { MOTION_ITEMS } from '../lib/library/motion.js';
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
// The gradients' component files, written from their recipes (lib/library/gradients.js),
// so registry.json's paths are real files. Never edit them by hand.
{
  const { GRADIENT_ITEMS, componentOf } = await import('../lib/library/gradients.js');
  const dir = join(WEB, 'registry/gradients');
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  for (const g of GRADIENT_ITEMS) writeFileSync(join(WEB, g.file), componentOf(g));
}

// Every item's "Copy prompt" brief as a text file, so an agent can be pointed at a URL.
{
  const { ALL_ITEMS } = await import('../lib/library/catalog.js');
  const { sourceOf, demoSourceOf, installedFileOf } = await import('../lib/library/view.js');
  const { promptFor } = await import('../lib/library/prompt.js');
  const { installCommand: installOf, isPublished: published } = await import('../lib/library/registry.js');
  const OUT_PROMPT = join(WEB, 'public/library-prompt');
  rmSync(OUT_PROMPT, { recursive: true, force: true });
  mkdirSync(OUT_PROMPT, { recursive: true });
  for (const item of ALL_ITEMS) writeFileSync(join(OUT_PROMPT, `${item.slug}.md`), `${promptFor(item, sourceOf(item), { demo: demoSourceOf(item), install: published(item.slug) ? installOf(item.slug) : null, file: installedFileOf(item) })}\n`);
}

// 2. Preview script and server-rendered HTML.
// Every file a preview page loads is addressed with a version made from its
// contents (?v=...), so it can be cached for a year and still change at once.
const hashOf = (buf) => createHash('sha256').update(buf).digest('hex').slice(0, 10);
const IMG = join(WEB, 'public/library-img');
const photoV = hashOf(Buffer.concat(readdirSync(IMG).sort().map((f) => readFileSync(join(IMG, f)))));
globalThis.__dlPhotoV = photoV;
rmSync(OUT_P, { recursive: true, force: true });
mkdirSync(join(OUT_P, 'fonts'), { recursive: true });
mkdirSync(TMP, { recursive: true });
const shared = {
  bundle: true, jsx: 'automatic', logLevel: 'warning',
  // The mobile screens import React Native; in the previews those names
  // resolve to small browser stand-ins.
  alias: {
    '@/lib/utils': resolve(WEB, 'registry/lib/utils.ts'),
    'react-native': resolve(WEB, 'registry/preview/shims/react-native.tsx'),
    'react-native-svg': resolve(WEB, 'registry/preview/shims/react-native-svg.tsx'),
    nativewind: resolve(WEB, 'registry/preview/shims/nativewind.ts'),
  },
  define: { 'process.env.NODE_ENV': '"production"' },
  // Sections, UI components and screens take live props from the library page.
  plugins: [livePlugin({ web: WEB, items: ALL_ITEMS.filter((s) => ['section', 'ui', 'app'].includes(s.kind)) })],
};
// The sounds: one small module of every recipe and the kit, for the gallery's previews.
const sounds = spawnSync(process.execPath, ['scripts/build-sounds.mjs'], { cwd: WEB, stdio: 'inherit' });
if (sounds.status !== 0) throw new Error('build-sounds failed');
await build({ ...shared, entryPoints: ['registry/preview/client.tsx'], outfile: join(OUT_P, 'preview.js'), format: 'iife', minify: true, target: 'es2020' });
await build({ ...shared, entryPoints: ['registry/preview/client-ui.tsx'], outfile: join(OUT_P, 'preview-ui.js'), format: 'iife', minify: true, target: 'es2020' });
// Inside node_modules so the bundle resolves react from this project.
const serverFile = join(TMP, 'server.mjs');
await build({ ...shared, entryPoints: ['registry/preview/server.tsx'], outfile: serverFile, format: 'esm', platform: 'node', packages: 'external' });
const base = await import(`${pathToFileURL(serverFile).href}?t=${Date.now()}`);
// The effects have their own script, so neither of the others grows.
const fx = fxEntries({ web: WEB, items: FX_ITEMS, split: true });
writeFileSync(join(TMP, 'fx-client.tsx'), fx.client);
writeFileSync(join(TMP, 'fx-server.tsx'), fx.server);
// The motions: the same kind of entry, with their own host. Built with the
// effects so the two share one copy of React.
const MOTION = { items: MOTION_ITEMS, hostFile: 'registry/preview/motion-host.tsx', hostName: 'MotionHost', demoOf: (m) => m.demo };
const mo = fxEntries({ web: WEB, split: true, ...MOTION });
writeFileSync(join(TMP, 'motion-client.tsx'), mo.client);
writeFileSync(join(TMP, 'motion-server.tsx'), mo.server);
// One module for the shared code and one chunk per effect.
await build({ ...shared, entryPoints: { 'preview-fx': join(TMP, 'fx-client.tsx'), 'preview-motion': join(TMP, 'motion-client.tsx') }, outdir: join(OUT_P, 'fx'), format: 'esm', splitting: true, minify: true, target: 'es2020', outExtension: { '.js': '.mjs' }, chunkNames: '[name]-[hash]' });
await build({ ...shared, entryPoints: [join(TMP, 'fx-server.tsx')], outfile: join(TMP, 'fx-server.mjs'), format: 'esm', platform: 'node', packages: 'external' });
const { renderFx, fxSlugs } = await import(`${pathToFileURL(join(TMP, 'fx-server.mjs')).href}?t=${Date.now()}`);
await build({ ...shared, entryPoints: [join(TMP, 'motion-server.tsx')], outfile: join(TMP, 'motion-server.mjs'), format: 'esm', platform: 'node', packages: 'external' });
const { renderFx: renderMotion, fxSlugs: motionSlugs } = await import(`${pathToFileURL(join(TMP, 'motion-server.mjs')).href}?t=${Date.now()}`);
// The mobile screens: one script, and the markup of each inside the phone frame.
const app = appEntries({ web: WEB, items: APP_ITEMS });
writeFileSync(join(TMP, 'app-client.tsx'), app.client);
writeFileSync(join(TMP, 'app-server.tsx'), app.server);
await build({ ...shared, entryPoints: [join(TMP, 'app-client.tsx')], outfile: join(OUT_P, 'preview-app.js'), format: 'iife', minify: true, target: 'es2020' });
await build({ ...shared, entryPoints: [join(TMP, 'app-server.tsx')], outfile: join(TMP, 'app-server.mjs'), format: 'esm', platform: 'node', packages: 'external' });
const { renderApp, appSlugs } = await import(`${pathToFileURL(join(TMP, 'app-server.mjs')).href}?t=${Date.now()}`);
const { uiSlugs } = base;
const slugs = [...base.slugs, ...fxSlugs, ...motionSlugs, ...appSlugs];
const render = (slug) => (fxSlugs.includes(slug) ? renderFx(slug) : motionSlugs.includes(slug) ? renderMotion(slug) : appSlugs.includes(slug) ? renderApp(slug) : base.render(slug));
const scriptOf = (slug) => (fxSlugs.includes(slug) ? 'fx/preview-fx.mjs' : motionSlugs.includes(slug) ? 'fx/preview-motion.mjs' : appSlugs.includes(slug) ? 'preview-app.js' : uiSlugs.includes(slug) ? 'preview-ui.js' : null);

// 3. Stylesheet: fonts, the stock and fitted themes, the pack tokens.
for (const [from, to] of FONT_FILES) cpSync(join(WEB, 'node_modules', from), join(OUT_P, 'fonts', to));
const css = previewCss({ web: WEB, sources: ['registry/website-pack', 'registry/ui', 'registry/effects', 'registry/preview/fx-host.tsx', 'registry/motion', 'registry/preview/motion-host.tsx', 'registry/mobile', 'registry/preview/phone.tsx'] });
const cssIn = join(TMP, 'preview.css');
writeFileSync(cssIn, css);
const tw = spawnSync(join(WEB, 'node_modules/.bin/tailwindcss'), ['-i', cssIn, '-o', join(OUT_P, 'preview.css'), '--minify'], { cwd: WEB, stdio: ['ignore', 'inherit', 'inherit'] });
if (tw.status !== 0) process.exit(tw.status ?? 1);
const v = (f) => `${f}?v=${hashOf(readFileSync(join(OUT_P, f)))}`;
{
  let out = readFileSync(join(OUT_P, 'preview.css'), 'utf8');
  for (const [, file] of FONT_FILES) out = out.split(`fonts/${file}`).join(`fonts/${v(`fonts/${file}`).slice(6)}`);
  writeFileSync(join(OUT_P, 'preview.css'), out);
}

// 4. One page per section. `?static` skips the script (the small previews on
// /library only need the picture). The theme comes from the hash and from a
// message posted by the library page; the page answers each message with its
// height (and reports again whenever it changes) so the frame can fit it.
const names = Object.fromEntries(ALL_ITEMS.map((s) => [s.slug, s.name]));
const components = Object.fromEntries(ALL_ITEMS.map((s) => [s.slug, s.component]));
const boot = bootScript;
const cssHref = v('preview.css');
for (const slug of slugs) {
  const title = slug === 'all' ? 'The whole Website pack' : names[slug];
  writeFileSync(join(OUT_P, `${slug}.html`), `<!doctype html>
<html lang="en" data-theme="none" data-slug="${slug}"${components[slug] ? ` data-component="${components[slug]}"` : ''} data-script="${v(scriptOf(slug) || 'preview.js')}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${title}: preview</title>
<link rel="stylesheet" href="${cssHref}">
<script>window.__dlPhotoV="${photoV}";${boot}</script>
</head>
<body><div id="root">${render(slug)}</div></body>
</html>
`);
}
const fxFiles = readdirSync(join(OUT_P, 'fx'));
const size = (f) => `${Math.round(readFileSync(join(OUT_P, f)).length / 1024)} KB`;
console.log(`library: ${pub.items.length} published registry items, ${slugs.length} preview pages, preview.css ${size('preview.css')}, preview.js ${size('preview.js')}, preview-ui.js ${size('preview-ui.js')}, preview-app.js ${size('preview-app.js')}, effects: shared ${size('fx/preview-fx.mjs')} + ${fxFiles.length - 2} chunks (effects and motions), largest ${Math.round(Math.max(...fxFiles.filter((f) => !/^preview-(?:fx|motion)\.mjs$/.test(f)).map((f) => readFileSync(join(OUT_P, 'fx', f)).length)) / 1024)} KB, ${Math.round(fxFiles.reduce((n, f) => n + readFileSync(join(OUT_P, 'fx', f)).length, 0) / 1024)} KB in all (registry at ${url})`);
