// Checks one effect on its own, without touching the shared build:
//
//   node scripts/check-fx.mjs <slug> [<slug> ...]
//
// For registry/effects/<slug>.tsx, its demo and its meta file it applies the
// library's source rules, renders the demo to HTML, builds a stylesheet and
// script just for it, and opens it in a browser:
//   - with reduced motion, in each fitted theme at 1280px, 390px and 360px:
//     contrast, sideways overflow, a screenshot of the still state
//   - with motion, at 1280px and 390px: screenshots at three moments, one
//     with the pointer moving over it, the frame rate, every control changed
//     in turn, replay, and any browser error
//   - as a card on /library: the dark designlang stage at 840 by 630, with
//     thumb={true} (card-dl-*.png)
// Screenshots go to node_modules/.cache/fx-check/<slug>/. Look at them.

import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { build } from 'esbuild';
import { previewCss, fxEntries } from './library-shared.mjs';
import { launch, measure, verdict } from './library-measure-core.mjs';
import { lintSource, lintEffect } from '../lib/library/rules.js';
import { FX_ITEMS, FX_PLANNED, FX_SOURCES, checkControls } from '../lib/library/effects.js';

const WEB = process.cwd();
const slugs = process.argv.slice(2);
if (!slugs.length) { console.log('usage: node scripts/check-fx.mjs <slug> [<slug> ...]'); process.exit(1); }
// The demos' photographs, read from disk here (see lib/library/photos.js).
const PHOTO_DIR = `${pathToFileURL(join(WEB, 'public/library-img')).href}/`;
globalThis.__dlPhotos = PHOTO_DIR;
const browser = await launch();
let failed = false;

for (const slug of slugs) {
  const out = join(WEB, 'node_modules/.cache/fx-check', slug);
  mkdirSync(out, { recursive: true });
  const file = `registry/effects/${slug}.tsx`;
  const demo = `registry/effects/demos/${slug}.tsx`;
  const metaFile = `registry/effects/meta/${slug}.json`;
  const problems = [];
  const notes = [];
  if (!FX_PLANNED.includes(slug) && existsSync(join(WEB, metaFile))) { const m0 = JSON.parse(readFileSync(join(WEB, metaFile), 'utf8')); if (!((m0.own === true || (m0.source && FX_SOURCES[m0.source.library] && m0.source.component)) && ['Text', 'Motion and interaction', 'Backgrounds', 'Page showpieces', 'Animated components'].includes(m0.group))) problems.push(`${slug} is not in the list in lib/library/effects.js, so its meta file needs "group" (one of the four group names) and "source": { "library", "component" } naming an allowed library`); }
  for (const f of [file, demo, metaFile]) if (!existsSync(join(WEB, f))) problems.push(`${f} is missing`);
  const item = FX_ITEMS.find((e) => e.slug === slug);
  if (problems.length || !item) { console.log(`${slug}: ${problems.join('; ') || 'not ready'}`); failed = true; continue; }
  const src = readFileSync(join(WEB, file), 'utf8');
  const meta = JSON.parse(readFileSync(join(WEB, metaFile), 'utf8'));
  problems.push(...lintEffect(src).map((p) => `${file} ${p}`), ...lintSource(readFileSync(join(WEB, demo), 'utf8')).map((p) => `${demo} ${p}`));
  if (!new RegExp(`export function ${meta.component}\\(`).test(src)) problems.push(`${file} does not export function ${meta.component}`);
  for (const key of ['name', 'component', 'summary', 'access']) if (!meta[key]) problems.push(`${metaFile} needs ${key}`);
  problems.push(...checkControls(slug, meta.controls));
  for (const c of meta.controls || []) if (!new RegExp(`\\b${c.prop}\\b`).test(src)) problems.push(`control ${c.prop} is not a prop of the component`);

  const shared = {
    bundle: true, jsx: 'automatic', logLevel: 'warning',
    alias: { '@/lib/utils': resolve(WEB, 'registry/lib/utils.ts') },
    define: { 'process.env.NODE_ENV': '"production"' },
  };
  const entries = fxEntries({ web: WEB, items: [item] });
  writeFileSync(join(out, 'server.tsx'), entries.server);
  writeFileSync(join(out, 'client.tsx'), entries.client);
  let html = '';
  try {
    await build({ ...shared, entryPoints: [join(out, 'client.tsx')], outfile: join(out, 'preview.js'), format: 'iife', minify: true, target: 'es2020' });
    await build({ ...shared, entryPoints: [join(out, 'server.tsx')], outfile: join(out, 'server.mjs'), format: 'esm', platform: 'node', packages: 'external' });
    const mod = await import(`${pathToFileURL(join(out, 'server.mjs')).href}?t=${Date.now()}`);
    html = mod.renderFx(slug);
  } catch (error) {
    console.log(`${slug}: does not build or render\n${error.message}`);
    failed = true;
    continue;
  }
  const kb = Math.round(readFileSync(join(out, 'preview.js')).length / 1024);
  writeFileSync(join(out, 'in.css'), previewCss({ web: WEB, sources: [file, demo, 'registry/preview/fx-host.tsx'], fonts: pathToFileURL(join(WEB, 'public/library-preview/fonts')).href }));
  const tw = spawnSync(join(WEB, 'node_modules/.bin/tailwindcss'), ['-i', join(out, 'in.css'), '-o', join(out, 'preview.css')], { cwd: WEB, stdio: ['ignore', 'ignore', 'inherit'] });
  if (tw.status !== 0) { console.log(`${slug}: the stylesheet does not build`); failed = true; continue; }
  writeFileSync(join(out, 'index.html'), `<!doctype html><html lang="en" data-theme="none" data-slug="${slug}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="preview.css"><script>window.__dlPhotos=${JSON.stringify(PHOTO_DIR)};(function(){var d=document.documentElement;function set(){d.dataset.theme=location.hash.slice(1)||'none'}set();addEventListener('hashchange',set);if(location.search.indexOf('thumb')>=0)d.dataset.thumb=''})()</script></head><body><div id="root">${html}</div><script src="preview.js"></script></body></html>`);
  const url = pathToFileURL(join(out, 'index.html')).href;

  const errors = [];
  const watch = (page, label) => {
    page.on('pageerror', (e) => errors.push(`${label}: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`${label}: ${m.text().slice(0, 240)}`); });
  };

  // 1. The still state, with reduced motion: must be readable and must fit.
  for (const theme of ['dl', 'stripe', 'linear', 'posthog']) {
    const all = { text: [], buttons: [], fields: [], images: 0 };
    let overflow = 0;
    for (const width of [1280, 390, 360]) {
      const page = await browser.newPage({ viewport: { width, height: 800 }, reducedMotion: 'reduce' });
      watch(page, `reduced ${theme} ${width}`);
      await page.goto(`${url}#${theme}`);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(350);
      const m = await page.evaluate(measure);
      all.text.push(...m.text); all.buttons.push(...m.buttons); all.fields.push(...m.fields); all.images += m.images;
      if (m.overflow > 0) { overflow = Math.max(overflow, m.overflow); problems.push(`reduced motion, ${theme}: ${m.overflow}px wider than a ${width}px screen`); }
      const moving = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);
      if (moving) problems.push(`reduced motion, ${theme} ${width}: ${moving} animation(s) still running`);
      if (width !== 360) await page.screenshot({ path: join(out, `reduced-${theme}-${width}.png`), fullPage: true });
      await page.close();
    }
    const v = verdict(all, overflow);
    if (!v.pass) problems.push(`reduced motion, ${theme}: contrast or fit fails ${JSON.stringify({ text: v.text, largeText: v.largeText, button: v.button, field: v.field, fits360: v.fits360 })}`);
    if (!all.text.length) notes.push(`reduced motion, ${theme}: no visible text was found; check the screenshot is not blank`);
  }

  // 2. With motion.
  const post = (page, data) => page.evaluate(([s, d]) => window.postMessage({ dlFx: s, ...d }, '*'), [slug, data]);
  for (const [width, theme] of [[1280, 'stripe'], [390, 'linear']]) {
    const page = await browser.newPage({ viewport: { width, height: 800 } });
    watch(page, `motion ${theme} ${width}`);
    await page.goto(`${url}#${theme}`);
    await page.evaluate(() => document.fonts.ready);
    for (const ms of [300, 1200, 3000]) {
      await page.waitForTimeout(ms === 300 ? 300 : ms === 1200 ? 900 : 1800);
      await page.screenshot({ path: join(out, `motion-${theme}-${width}-${ms}ms.png`), fullPage: true });
    }
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (over > 0) problems.push(`with motion, ${theme}: ${over}px wider than a ${width}px screen`);
    const box = await page.locator('#root').boundingBox();
    if (box) {
      for (let i = 0; i <= 24; i++) await page.mouse.move(box.x + box.width * (0.2 + 0.6 * (i / 24)), box.y + Math.min(box.height, 800) * (0.35 + 0.25 * Math.sin(i / 4)), { steps: 2 });
      await page.waitForTimeout(120);
      await page.screenshot({ path: join(out, `pointer-${theme}-${width}.png`), fullPage: true });
      await page.mouse.down(); await page.mouse.up();
      await page.waitForTimeout(250);
      await page.screenshot({ path: join(out, `pressed-${theme}-${width}.png`), fullPage: true });
    }
    if (width === 1280) {
      const fps = await page.evaluate(() => new Promise((done) => { let n = 0; const t0 = performance.now(); const tick = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(tick); else done(Math.round(n / 2)); }; requestAnimationFrame(tick); }));
      notes.push(`frame rate with the pointer over it, headless: ${fps} a second`);
      if (fps < 30) problems.push(`frame rate is ${fps} a second in the headless browser; it should hold 50 or more`);
      // Every control, one value at a time, then all at their far end.
      const far = {};
      for (const c of item.controls) {
        const tries = c.type === 'range' ? [c.min, c.max] : c.type === 'toggle' ? [!c.default] : c.type === 'text' ? ['Hi', 'A much longer line of text than the default one, to see it wrap'] : c.options.map((o) => o.value).filter((v) => v !== c.default);
        for (const v of tries) { await post(page, { values: { [c.prop]: v } }); await page.waitForTimeout(140); }
        far[c.prop] = c.type === 'text' ? c.default : tries[tries.length - 1];
      }
      await post(page, { values: far, replay: true });
      await page.waitForTimeout(1200);
      await page.screenshot({ path: join(out, 'controls-far-end.png'), fullPage: true });
      const overFar = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (overFar > 0) problems.push(`with every control at its far end the page is ${overFar}px too wide`);
      await post(page, { values: {}, replay: true });
      await page.waitForTimeout(500);
      await page.screenshot({ path: join(out, 'replayed-500ms.png'), fullPage: true });
    }
    await page.close();
  }
  // 3. As a card on /library: the dark stage, 840 by 630, shown at half size,
  // the demo called with thumb={true}.
  {
    const page = await browser.newPage({ viewport: { width: 840, height: 630 } });
    watch(page, 'card');
    await page.goto(`${url.replace('index.html', 'index.html?thumb')}#dl`);
    await page.evaluate(() => document.fonts.ready);
    for (const ms of [600, 2000]) {
      await page.waitForTimeout(ms === 600 ? 600 : 1400);
      await page.screenshot({ path: join(out, `card-dl-${ms}ms.png`) });
    }
    const over = await page.evaluate(() => [document.documentElement.scrollWidth - document.documentElement.clientWidth, document.documentElement.scrollHeight - document.documentElement.clientHeight]);
    if (over[0] > 0) problems.push(`as a card it is ${over[0]}px too wide`);
    if (over[1] > 0) notes.push(`as a card the demo is ${over[1]}px taller than the card (840 by 630) and is cut off at the bottom; with thumb={true} it should fit`);
    await page.close();
  }
  problems.push(...[...new Set(errors)].map((e) => `browser error, ${e}`));
  console.log(`${slug}: ${problems.length ? `${problems.length} problem(s)\n  - ${problems.join('\n  - ')}` : 'passes'}\n  script alone ${kb} KB (includes React, about 190 KB). ${notes.join('. ')}.\n  Screenshots: node_modules/.cache/fx-check/${slug}/`);
  if (problems.length) failed = true;
}
await browser.close();
process.exit(failed ? 1 : 0);
