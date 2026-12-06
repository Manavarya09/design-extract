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

import { writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { launch, measure, worst, round, verdict } from './library-measure-core.mjs';
import { THEME_KEYS } from '../lib/library/sections.js';
import { ALL_ITEMS } from '../lib/library/catalog.js';

const WEB = process.cwd();
const PREVIEWS = join(WEB, 'public/library-preview');
const shotsAt = process.argv.indexOf('--shots');
const SHOTS = shotsAt > 0 ? process.argv[shotsAt + 1] : null;
const WIDTHS = [1280, 360];

const browser = await launch();
const out = {};
const problems = [];
const notes = [];
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
for (const { slug } of [...ALL_ITEMS, { slug: 'all' }]) {
  out[slug] = {};
  for (const theme of THEME_KEYS) {
    const all = { text: [], buttons: [], fields: [], images: 0 };
    let overflow360 = 0;
    for (const width of WIDTHS) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      await page.goto(`${pathToFileURL(join(PREVIEWS, `${slug}.html`)).href}#${theme}`);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(() => document.querySelector('script[src^="preview"]') && document.readyState === 'complete');
      const m = await page.evaluate(measure);
      all.text.push(...m.text); all.buttons.push(...m.buttons); all.fields.push(...m.fields); all.images += m.images;
      if (width === 360) overflow360 = m.overflow;
      if (SHOTS) await page.locator('#root').screenshot({ path: join(SHOTS, `${slug}-${theme}-${width}.png`) });
      await page.close();
    }
    out[slug][theme] = verdict(all, overflow360);
    const pass = out[slug][theme].pass;
    // The stock theme is reported as it is; only a fitted theme can fail the run.
    if (!pass) (theme === 'none' ? notes : problems).push(`${slug} / ${theme}: ${JSON.stringify(out[slug][theme])}`);
  }
}
await browser.close();
writeFileSync(join(WEB, 'lib/library/readability.json'), `${JSON.stringify({ method: 'WCAG 2 contrast ratio of rendered text against its painted background, lowest value found at 1280px and 360px wide', thresholds: { text: 4.5, largeText: 3, button: 4.5, field: 3 }, sections: out }, null, 2)}\n`);
console.log(problems.length ? `FAILED:\n${problems.join('\n')}` : `readability: ${Object.keys(out).length} pages x ${THEME_KEYS.length} themes measured; every fitted theme passes; ${notes.length} pages fall short with nothing fitted`);
process.exit(problems.length ? 1 : 0);
