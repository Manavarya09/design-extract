// Measures every preview page in a real browser and writes the result to
// lib/library/readability.json, which the library pages show.
//
// For each section, in each theme, at 1280px and at 360px wide, it walks the
// rendered page and computes the WCAG 2 contrast ratio of every piece of
// visible text against the background actually painted behind it (colours
// are read back from a canvas, so any CSS colour format works and
// see-through layers are blended). It also records filled buttons, form
// field edges, and whether the page is wider than a 360px screen.
//
// Run from website/, after build-library:  node scripts/measure-library.mjs
// --shots <dir> also saves a screenshot of every page it measures.

import { writeFileSync, mkdirSync, existsSync, readFileSync } from 'node:fs';
import { join, normalize } from 'node:path';
import { createServer } from 'node:http';
import { launch, measure, verdict } from './library-measure-core.mjs';
import { THEME_KEYS } from '../lib/library/sections.js';
import { ALL_ITEMS } from '../lib/library/catalog.js';

const WEB = process.cwd();
const PREVIEWS = join(WEB, 'public/library-preview');
const shotsAt = process.argv.indexOf('--shots');
const SHOTS = shotsAt > 0 ? process.argv[shotsAt + 1] : null;
const WIDTHS = [1280, 360];

// The previews are served from a local address: the effects' script is a
// module, which a browser will not load from a file path.
const TYPES = { html: 'text/html', css: 'text/css', js: 'text/javascript', mjs: 'text/javascript', woff2: 'font/woff2', webp: 'image/webp' };
const server = createServer((req, res) => {
  // The demos' photographs are served from /library-img/, beside the previews.
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const root = path.startsWith('/library-img/') ? join(WEB, 'public') : PREVIEWS;
  const file = normalize(join(root, path));
  if (!file.startsWith(root) || !existsSync(file)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[file.split('.').pop()] || 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const BASE = `http://127.0.0.1:${server.address().port}`;

const browser = await launch();
const out = {};
const problems = [];
const notes = [];
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const jobs = [];
for (const { slug, kind } of [...ALL_ITEMS, { slug: 'all' }]) {
  out[slug] = {};
  // An effect is also measured on the dark stage, where it opens, and a
  // mobile screen in the same dark colours.
  for (const theme of kind === 'fx' || kind === 'motion' || kind === 'app' ? ['dl', ...THEME_KEYS] : THEME_KEYS) jobs.push({ slug, theme });
}
async function run({ slug, theme }) {
  const all = { text: [], buttons: [], fields: [], images: 0 };
  let overflow360 = 0;
  for (const width of WIDTHS) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    await page.goto(`${BASE}/${slug}.html#${theme}`);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => document.querySelector('script[src*="preview"]') && document.readyState === 'complete');
    // An effect's own chunk arrives after the shared script.
    if (await page.evaluate(() => /\.mjs(\?|$)/.test(document.documentElement.dataset.script || ''))) await page.waitForLoadState('networkidle');
    const m = await page.evaluate(measure);
    all.text.push(...m.text); all.buttons.push(...m.buttons); all.fields.push(...m.fields); all.images += m.images;
    if (width === 360) overflow360 = m.overflow;
    if (SHOTS) await page.locator('#root').screenshot({ path: join(SHOTS, `${slug}-${theme}-${width}.png`) });
    await page.close();
  }
  out[slug][theme] = verdict(all, overflow360);
}
let next = 0;
await Promise.all(Array.from({ length: 6 }, async () => { while (next < jobs.length) await run(jobs[next++]); }));
// Written in a fixed order, so the file does not change between runs.
for (const slug of Object.keys(out)) {
  const themes = Object.keys(out[slug]).sort((x, y) => ['dl', ...THEME_KEYS].indexOf(x) - ['dl', ...THEME_KEYS].indexOf(y));
  out[slug] = Object.fromEntries(themes.map((t) => [t, out[slug][t]]));
  // The stock theme is reported as it is; only a fitted theme can fail the run.
  for (const t of themes) if (!out[slug][t].pass) (t === 'none' ? notes : problems).push(`${slug} / ${t}: ${JSON.stringify(out[slug][t])}`);
}
server.close();
await browser.close();
writeFileSync(join(WEB, 'lib/library/readability.json'), `${JSON.stringify({ method: 'WCAG 2 contrast ratio of rendered text against its painted background, lowest value found at 1280px and 360px wide', thresholds: { text: 4.5, largeText: 3, button: 4.5, field: 3 }, sections: out }, null, 2)}\n`);
console.log(problems.length ? `FAILED:\n${problems.join('\n')}` : `readability: ${Object.keys(out).length} pages x ${THEME_KEYS.length} themes measured; every fitted theme passes; ${notes.length} pages fall short with nothing fitted`);
process.exit(problems.length ? 1 : 0);
