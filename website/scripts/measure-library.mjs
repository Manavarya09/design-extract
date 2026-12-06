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
import { chromium } from 'playwright-core';
import { SECTIONS, THEME_KEYS } from '../lib/library/sections.js';

const WEB = process.cwd();
const PREVIEWS = join(WEB, 'public/library-preview');
const shotsAt = process.argv.indexOf('--shots');
const SHOTS = shotsAt > 0 ? process.argv[shotsAt + 1] : null;
const WIDTHS = [1280, 360];

async function launch() {
  try { return await chromium.launch(); } catch { /* fall through to whatever is installed */ }
  const cache = join(homedir(), 'Library/Caches/ms-playwright');
  const shells = existsSync(cache) ? readdirSync(cache).filter((d) => d.startsWith('chromium-')).sort().reverse() : [];
  for (const dir of shells) {
    for (const rel of ['chrome-mac/Chromium.app/Contents/MacOS/Chromium', 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing', 'chrome-linux/chrome']) {
      const executablePath = join(cache, dir, rel);
      if (existsSync(executablePath)) return chromium.launch({ executablePath });
    }
  }
  return chromium.launch({ channel: 'chrome' });
}

// Runs in the page.
function measure() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const seen = new Map();
  const rgba = (css) => {
    if (seen.has(css)) return seen.get(css);
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = '#000';
    ctx.fillStyle = css;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    // Canvas stores colour premultiplied; undo that for see-through colours.
    const out = a === 0 ? [0, 0, 0, 0] : [r, g, b, a / 255];
    seen.set(css, out);
    return out;
  };
  const over = (top, under) => {
    const a = top[3];
    return [0, 1, 2].map((i) => top[i] * a + under[i] * (1 - a)).concat(1);
  };
  const lin = (c) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const hex = (c) => `#${c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

  // The colour painted behind an element: every ancestor's background, from
  // the page down, blended in order.
  const backdrop = (el, includeSelf) => {
    const chain = [];
    for (let n = includeSelf ? el : el.parentElement; n; n = n.parentElement) chain.unshift(n);
    let bg = [255, 255, 255, 1];
    let image = false;
    for (const n of chain) {
      const cs = getComputedStyle(n);
      if (cs.backgroundImage !== 'none') image = true;
      bg = over(rgba(cs.backgroundColor), bg);
    }
    return { bg, image };
  };
  const shown = (el) => {
    if (el.closest('[inert], [hidden], [aria-hidden="true"]')) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    const cs = getComputedStyle(el);
    return cs.visibility !== 'hidden' && cs.display !== 'none' && cs.clipPath === 'none' && cs.clip === 'auto';
  };

  const text = [];
  const buttons = [];
  const fields = [];
  let images = 0;
  for (const el of document.querySelectorAll('#root *')) {
    if (!shown(el)) continue;
    const cs = getComputedStyle(el);
    const own = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).map((n) => n.textContent.trim()).join(' ');
    if (own) {
      const { bg, image } = backdrop(el, true);
      if (image) images += 1;
      const fg = over(rgba(cs.color), bg);
      const px = parseFloat(cs.fontSize);
      const large = px >= 24 || (px >= 18.66 && Number(cs.fontWeight) >= 700);
      text.push({ ratio: ratio(fg, bg), large, fg: hex(fg), bg: hex(bg), sample: own.slice(0, 48), px });
    }
    const fill = rgba(cs.backgroundColor);
    if (el.matches('a, button, label') && fill[3] > 0.5 && el.textContent.trim()) {
      const bg = over(fill, backdrop(el, false).bg);
      const fg = over(rgba(cs.color), bg);
      buttons.push({ ratio: ratio(fg, bg), fg: hex(fg), bg: hex(bg), sample: el.textContent.trim().slice(0, 48) });
    }
    if (el.matches('input, textarea, select')) {
      const around = backdrop(el, false).bg;
      const inside = over(fill, around);
      const edge = over(rgba(cs.borderTopColor), around);
      fields.push({ ratio: ratio(edge, around), fg: hex(edge), bg: hex(around), sample: 'field edge' });
      const ph = getComputedStyle(el, '::placeholder');
      if (el.placeholder) text.push({ ratio: ratio(over(rgba(ph.color), inside), inside), large: false, fg: hex(over(rgba(ph.color), inside)), bg: hex(inside), sample: `placeholder: ${el.placeholder}`, px: parseFloat(cs.fontSize) });
    }
  }
  return { text, buttons, fields, images, overflow: document.documentElement.scrollWidth - window.innerWidth };
}

const worst = (list) => list.reduce((low, item) => (!low || item.ratio < low.ratio ? item : low), null);
const round = (item) => (item ? { ratio: Math.floor(item.ratio * 100) / 100, fg: item.fg, bg: item.bg, sample: item.sample } : null);

const browser = await launch();
const out = {};
const problems = [];
const notes = [];
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
for (const { slug } of [...SECTIONS, { slug: 'all' }]) {
  out[slug] = {};
  for (const theme of THEME_KEYS) {
    const all = { text: [], buttons: [], fields: [], images: 0 };
    let overflow360 = 0;
    for (const width of WIDTHS) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      await page.goto(`${pathToFileURL(join(PREVIEWS, `${slug}.html`)).href}#${theme}`);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(() => document.querySelector('script[src="preview.js"]') && document.readyState === 'complete');
      const m = await page.evaluate(measure);
      all.text.push(...m.text); all.buttons.push(...m.buttons); all.fields.push(...m.fields); all.images += m.images;
      if (width === 360) overflow360 = m.overflow;
      if (SHOTS) await page.locator('#root').screenshot({ path: join(SHOTS, `${slug}-${theme}-${width}.png`) });
      await page.close();
    }
    const body = worst(all.text.filter((t) => !t.large));
    const large = worst(all.text.filter((t) => t.large));
    const button = worst(all.buttons);
    const field = worst(all.fields);
    const pass = (!body || body.ratio >= 4.5) && (!large || large.ratio >= 3) && (!button || button.ratio >= 4.5) && (!field || field.ratio >= 3) && overflow360 <= 0 && all.images === 0;
    out[slug][theme] = { text: round(body), largeText: round(large), button: round(button), field: round(field), pieces: all.text.length, fits360: overflow360 <= 0, pass };
    // The stock theme is reported as it is; only a fitted theme can fail the run.
    if (!pass) (theme === 'none' ? notes : problems).push(`${slug} / ${theme}: ${JSON.stringify(out[slug][theme])}`);
  }
}
await browser.close();
writeFileSync(join(WEB, 'lib/library/readability.json'), `${JSON.stringify({ method: 'WCAG 2 contrast ratio of rendered text against its painted background, lowest value found at 1280px and 360px wide', thresholds: { text: 4.5, largeText: 3, button: 4.5, field: 3 }, sections: out }, null, 2)}\n`);
console.log(problems.length ? `FAILED:\n${problems.join('\n')}` : `readability: ${Object.keys(out).length} pages x ${THEME_KEYS.length} themes measured; every fitted theme passes; ${notes.length} pages fall short with nothing fitted`);
process.exit(problems.length ? 1 : 0);
