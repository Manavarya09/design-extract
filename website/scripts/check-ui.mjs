// Checks one UI component on its own, without touching the shared build:
//
//   node scripts/check-ui.mjs <slug> [<slug> ...]
//
// For registry/ui/<slug>.tsx and its demo registry/ui/demos/<slug>.tsx it
// applies the library's source rules, renders the demo to HTML, builds a
// stylesheet and script just for it, opens it in a browser in each fitted
// theme at 1280px and 390px, measures contrast and sideways overflow, and
// saves screenshots to node_modules/.cache/ui-check/<slug>/.

import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { build } from 'esbuild';
import { previewCss } from './library-shared.mjs';
import { launch, measure, verdict } from './library-measure-core.mjs';
import { lintSource } from '../lib/library/rules.js';

const WEB = process.cwd();
const slugs = process.argv.slice(2);
if (!slugs.length) { console.log('usage: node scripts/check-ui.mjs <slug> [<slug> ...]'); process.exit(1); }
const browser = await launch();
let failed = false;

for (const slug of slugs) {
  const out = join(WEB, 'node_modules/.cache/ui-check', slug);
  mkdirSync(out, { recursive: true });
  const file = `registry/ui/${slug}.tsx`;
  const demo = `registry/ui/demos/${slug}.tsx`;
  const problems = [];
  for (const f of [file, demo]) if (!existsSync(join(WEB, f))) problems.push(`${f} is missing`);
  if (problems.length) { console.log(`${slug}: ${problems.join('; ')}`); failed = true; continue; }
  const src = readFileSync(join(WEB, file), 'utf8');
  problems.push(...lintSource(src).map((p) => `${file} ${p}`), ...lintSource(readFileSync(join(WEB, demo), 'utf8')).map((p) => `${demo} ${p}`));
  if (!/from "@\/lib\/utils"/.test(src)) problems.push(`${file} does not use cn() from "@/lib/utils"`);
  if (!/no third-party code|Built on/.test(src.split('\n').slice(0, 12).join('\n'))) problems.push(`${file}: the header comment must say "no third-party code" or "Built on <primitive> (MIT)"`);
  if (/from "radix-ui"/.test(src) && !/Built on Radix/.test(src)) problems.push(`${file} imports radix-ui without a "Built on Radix" credit in its header`);

  const shared = {
    bundle: true, jsx: 'automatic', logLevel: 'warning',
    alias: { '@/lib/utils': resolve(WEB, 'registry/lib/utils.ts') },
    define: { 'process.env.NODE_ENV': '"production"' },
  };
  const wrap = `import Demo from ${JSON.stringify(resolve(WEB, demo))};\nimport { UiCanvas } from ${JSON.stringify(resolve(WEB, 'registry/preview/canvas.tsx'))};\nconst node = <UiCanvas><Demo /></UiCanvas>;\n`;
  writeFileSync(join(out, 'server.tsx'), `import { renderToString } from "react-dom/server";\n${wrap}export const html = renderToString(node);\n`);
  writeFileSync(join(out, 'client.tsx'), `import { hydrateRoot } from "react-dom/client";\n${wrap}hydrateRoot(document.getElementById("root")!, node);\n`);
  let html = '';
  try {
    await build({ ...shared, entryPoints: [join(out, 'client.tsx')], outfile: join(out, 'preview.js'), format: 'iife', minify: true, target: 'es2020' });
    await build({ ...shared, entryPoints: [join(out, 'server.tsx')], outfile: join(out, 'server.mjs'), format: 'esm', platform: 'node', packages: 'external' });
    ({ html } = await import(`${pathToFileURL(join(out, 'server.mjs')).href}?t=${Date.now()}`));
  } catch (error) {
    console.log(`${slug}: does not build or render\n${error.message}`);
    failed = true;
    continue;
  }
  writeFileSync(join(out, 'in.css'), previewCss({ web: WEB, sources: [file, demo, 'registry/preview/canvas.tsx'], fonts: pathToFileURL(join(WEB, 'public/library-preview/fonts')).href }));
  const tw = spawnSync(join(WEB, 'node_modules/.bin/tailwindcss'), ['-i', join(out, 'in.css'), '-o', join(out, 'preview.css')], { cwd: WEB, stdio: ['ignore', 'ignore', 'inherit'] });
  if (tw.status !== 0) { console.log(`${slug}: the stylesheet does not build`); failed = true; continue; }
  writeFileSync(join(out, 'index.html'), `<!doctype html><html lang="en" data-theme="none" data-slug="${slug}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="preview.css"><script>(function(){var d=document.documentElement;function set(){d.dataset.theme=location.hash.slice(1)||'none'}set();addEventListener('hashchange',set)})()</script></head><body><div id="root">${html}</div><script src="preview.js"></script></body></html>`);

  const errors = [];
  for (const theme of ['stripe', 'linear', 'posthog']) {
    const all = { text: [], buttons: [], fields: [], images: 0 };
    let overflow = 0;
    for (const width of [1280, 390, 360]) {
      const page = await browser.newPage({ viewport: { width, height: 800 }, reducedMotion: 'reduce' });
      page.on('pageerror', (e) => errors.push(`${theme} ${width}: ${e.message}`));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(`${theme} ${width}: ${m.text().slice(0, 200)}`); });
      await page.goto(`${pathToFileURL(join(out, 'index.html')).href}#${theme}`);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(250);
      const m = await page.evaluate(measure);
      all.text.push(...m.text); all.buttons.push(...m.buttons); all.fields.push(...m.fields); all.images += m.images;
      if (m.overflow > 0) { overflow = Math.max(overflow, m.overflow); problems.push(`${theme}: ${m.overflow}px wider than a ${width}px screen`); }
      if (width !== 360) await page.screenshot({ path: join(out, `${theme}-${width}.png`), fullPage: true });
      await page.close();
    }
    const v = verdict(all, overflow);
    if (!v.pass) problems.push(`${theme}: contrast or fit fails ${JSON.stringify({ text: v.text, largeText: v.largeText, button: v.button, field: v.field, fits360: v.fits360 })}`);
  }
  problems.push(...[...new Set(errors)].map((e) => `browser error, ${e}`));
  console.log(problems.length ? `${slug}: ${problems.length} problem(s)\n  - ${problems.join('\n  - ')}` : `${slug}: passes. Screenshots in node_modules/.cache/ui-check/${slug}/ (stripe|linear|posthog)-(1280|390).png`);
  if (problems.length) failed = true;
}
await browser.close();
process.exit(failed ? 1 : 0);
