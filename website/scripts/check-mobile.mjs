// Checks one mobile screen on its own, without touching the shared build:
//
//   node scripts/check-mobile.mjs <id> [<id> ...]
//
// For registry/mobile/<id>.tsx, its demo and its meta file it applies the
// rules that keep a screen runnable in React Native (lib/library/mobile.js),
// renders the demo in the phone frame, and opens it in a browser in each
// theme: contrast, anything that runs past the edge of the screen, controls
// smaller than 44 points, browser errors, and a screenshot.
// Screenshots go to node_modules/.cache/mobile-check/<id>/. Look at them.

import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { build } from 'esbuild';
import { previewCss, appEntries } from './library-shared.mjs';
import { launch, measure, verdict } from './library-measure-core.mjs';
import { APP_GROUP_NAMES, checkScreen } from '../lib/library/mobile.js';

const WEB = process.cwd();
const ids = process.argv.slice(2);
if (!ids.length) { console.log('usage: node scripts/check-mobile.mjs <id> [<id> ...]'); process.exit(1); }
// The demos' photographs, read from disk here (see lib/library/photos.js).
const PHOTO_DIR = `${pathToFileURL(join(WEB, 'public/library-img')).href}/`;
globalThis.__dlPhotos = PHOTO_DIR;
const browser = await launch();
let failed = false;

for (const id of ids) {
  const out = join(WEB, 'node_modules/.cache/mobile-check', id);
  mkdirSync(out, { recursive: true });
  const file = `registry/mobile/${id}.tsx`;
  const demo = `registry/mobile/demos/${id}.tsx`;
  const metaFile = `registry/mobile/meta/${id}.json`;
  const missing = [file, demo, metaFile].filter((f) => !existsSync(join(WEB, f)));
  if (missing.length) { console.log(`${id}: missing ${missing.join(', ')}`); failed = true; continue; }
  const problems = [];
  const notes = [];
  const src = readFileSync(join(WEB, file), 'utf8');
  let meta = {};
  try { meta = JSON.parse(readFileSync(join(WEB, metaFile), 'utf8')); } catch { problems.push(`${metaFile} is not valid JSON`); }
  problems.push(...checkScreen(file, src), ...checkScreen(demo, readFileSync(join(WEB, demo), 'utf8')));
  for (const key of ['name', 'component', 'summary', 'access', 'group']) if (!meta[key]) problems.push(`${metaFile} needs ${key}`);
  if (meta.group && !APP_GROUP_NAMES.includes(meta.group)) problems.push(`group must be one of: ${APP_GROUP_NAMES.join(', ')}`);
  if (meta.component && !new RegExp(`export function ${meta.component}\\(`).test(src)) problems.push(`${file} does not export function ${meta.component}`);
  if (!/^\/\/ designlang mobile: /.test(src)) problems.push(`${file} must start with the "// designlang mobile: <Name>." header`);

  const shared = {
    bundle: true, jsx: 'automatic', logLevel: 'warning',
    alias: { 'react-native': resolve(WEB, 'registry/preview/shims/react-native.tsx'), 'react-native-svg': resolve(WEB, 'registry/preview/shims/react-native-svg.tsx'), nativewind: resolve(WEB, 'registry/preview/shims/nativewind.ts') },
    define: { 'process.env.NODE_ENV': '"production"' },
  };
  const slug = `mobile-${id}`;
  const entries = appEntries({ web: WEB, items: [{ slug, demo }] });
  writeFileSync(join(out, 'server.tsx'), entries.server);
  writeFileSync(join(out, 'client.tsx'), entries.client);
  let html = '';
  try {
    await build({ ...shared, entryPoints: [join(out, 'client.tsx')], outfile: join(out, 'preview.js'), format: 'iife', minify: true, target: 'es2020' });
    await build({ ...shared, entryPoints: [join(out, 'server.tsx')], outfile: join(out, 'server.mjs'), format: 'esm', platform: 'node', packages: 'external' });
    html = (await import(`${pathToFileURL(join(out, 'server.mjs')).href}?t=${Date.now()}`)).renderApp(slug);
  } catch (error) {
    console.log(`${id}: does not build or render\n${error.message}`);
    failed = true;
    continue;
  }
  writeFileSync(join(out, 'in.css'), previewCss({ web: WEB, sources: [file, demo, 'registry/mobile/lib', 'registry/preview/phone.tsx'], fonts: pathToFileURL(join(WEB, 'node_modules/.cache/mobile-check/fonts')).href }));
  const tw = spawnSync(join(WEB, 'node_modules/.bin/tailwindcss'), ['-i', join(out, 'in.css'), '-o', join(out, 'preview.css')], { cwd: WEB, stdio: ['ignore', 'ignore', 'inherit'] });
  if (tw.status !== 0) { console.log(`${id}: the stylesheet does not build`); failed = true; continue; }
  writeFileSync(join(out, 'index.html'), `<!doctype html><html lang="en" data-theme="none" data-slug="${slug}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="preview.css"><script>window.__dlPhotos=${JSON.stringify(PHOTO_DIR)};(function(){var d=document.documentElement;function set(){d.dataset.theme=location.hash.slice(1)||'none'}set();addEventListener('hashchange',set)})()</script></head><body><div id="root">${html}</div><script src="preview.js"></script></body></html>`);
  const url = pathToFileURL(join(out, 'index.html')).href;

  const errors = [];
  for (const theme of ['stripe', 'linear', 'posthog', 'dl', 'none']) {
    const all = { text: [], buttons: [], fields: [], images: 0 };
    for (const width of [460, 360]) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 240)); });
      await page.goto(`${url}#${theme}`);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(250);
      const m = await page.evaluate(measure);
      all.text.push(...m.text); all.buttons.push(...m.buttons); all.fields.push(...m.fields);
      if (m.overflow > 0) problems.push(`${theme}: the page is ${m.overflow}px wider than ${width}px`);
      if (theme === 'stripe') {
        // What runs past the screen, and what is too small to press.
        const found = await page.evaluate(() => {
          const screen = document.querySelector('#root .rn-view');
          const box = screen.getBoundingClientRect();
          const name = (el) => (el.getAttribute('aria-label') || el.textContent || el.className).trim().slice(0, 40);
          const past = [];
          for (const el of screen.querySelectorAll('.rn-view, .rn-text, .rn-input')) {
            const r = el.getBoundingClientRect();
            if (!r.width || !r.height) continue;
            const scroller = el.parentElement.closest('.rn-scroll');
            const within = scroller ? scroller.getBoundingClientRect() : box;
            const sideways = scroller && scroller.classList.contains('rn-scroll-x');
            const down = scroller && scroller.classList.contains('rn-scroll-y');
            if (!sideways && (r.right > within.right + 1 || r.left < within.left - 1)) past.push(`"${name(el)}" runs ${Math.round(Math.max(r.right - within.right, within.left - r.left))}px past the side`);
            else if (!down && !scroller && r.bottom > box.bottom + 1) past.push(`"${name(el)}" runs ${Math.round(r.bottom - box.bottom)}px below the screen (use a ScrollView, or less content)`);
          }
          const small = [...screen.querySelectorAll('.rn-press')].map((el) => [el, el.getBoundingClientRect()]).filter(([, r]) => r.width && (r.height < 43.5 || r.width < 43.5)).map(([el, r]) => `"${name(el)}" ${Math.round(r.width)}x${Math.round(r.height)}`);
          const untexted = [...screen.querySelectorAll('.rn-view')].filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())).map(name);
          const unnamed = [...screen.querySelectorAll('.rn-press, .rn-input')].filter((el) => !(el.getAttribute('aria-label') || el.textContent.trim())).length;
          return { past: past.slice(0, 8), small, untexted, unnamed };
        });
        problems.push(...found.past.map((p) => `at ${width}px: ${p}`));
        if (found.untexted.length) problems.push(`text placed straight inside a View or Pressable (React Native needs it in a Text): ${found.untexted.join(', ')}`);
        if (found.unnamed) problems.push(`${found.unnamed} control(s) have neither text nor an accessibilityLabel`);
        if (found.small.length && width === 460) problems.push(`controls smaller than 44 points on a side (make the Pressable itself 44, e.g. min-h-11 min-w-11): ${found.small.join(', ')}`);
      }
      if (width === 460) await page.screenshot({ path: join(out, `${theme}.png`) });
      await page.close();
    }
    const v = verdict(all, 0);
    if (!v.pass && theme !== 'none') problems.push(`${theme}: contrast fails ${JSON.stringify({ text: v.text, largeText: v.largeText, button: v.button, field: v.field })}`);
    if (!v.pass && theme === 'none') notes.push('contrast falls short in the unfitted theme');
  }
  problems.push(...[...new Set(errors)].map((e) => `browser error: ${e}`));
  const unique = [...new Set(problems)];
  console.log(`${id}: ${unique.length ? `${unique.length} problem(s)\n  - ${unique.join('\n  - ')}` : 'passes'}\n  ${notes.join('. ')}${notes.length ? '.\n  ' : ''}Screenshots: node_modules/.cache/mobile-check/${id}/ (stripe, linear, posthog, dl, none)`);
  if (unique.length) failed = true;
}
await browser.close();
process.exit(failed ? 1 : 0);
