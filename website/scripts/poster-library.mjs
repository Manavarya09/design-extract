// Takes one picture of every preview page, for the cards on /library and the
// "more like this" rows: public/library-poster/<slug>.webp, and a list of
// them in lib/library/posters.json. A card shows its picture and only loads
// the live preview when it is pointed at, so the gallery opens with no frames.
//
// An effect or a motion is photographed a moment after it starts, with motion
// on, in the dark stage its card uses. Everything else is photographed still.
// While each page is open this also notes which script files it asked for,
// so the item's own page can ask for them early.
//
// Only what is in the catalogue is photographed: a held effect has no page
// and gets no picture.
//
// Run from website/, after build-library:  node scripts/poster-library.mjs

import { writeFileSync, mkdirSync, rmSync, existsSync, readFileSync } from 'node:fs';
import { join, normalize } from 'node:path';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { launch } from './library-measure-core.mjs';
import { ALL_ITEMS } from '../lib/library/catalog.js';

const WEB = process.cwd();
const PREVIEWS = join(WEB, 'public/library-preview');
const OUT = join(WEB, 'public/library-poster');
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

const TYPES = { html: 'text/html', css: 'text/css', js: 'text/javascript', mjs: 'text/javascript', woff2: 'font/woff2', webp: 'image/webp' };
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const root = (path.startsWith('/library-img/') || path.startsWith('/library-art/')) ? join(WEB, 'public') : PREVIEWS;
  const file = normalize(join(root, path));
  if (!file.startsWith(root) || !existsSync(file)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[file.split('.').pop()] || 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const BASE = `http://127.0.0.1:${server.address().port}`;

// What the card's frame is: the page at this size, shown smaller. The picture
// is saved at `width`, about twice the width of a card.
const SHAPES = {
  live: { view: [840, 630], scale: 1, width: 720, query: 'thumb#dl' },
  still: { view: [840, 630], scale: 1, width: 720, query: 'static#none' },
  app: { view: [532, 1011], scale: 1, width: 420, query: 'static#none' },
};
const shapeOf = (kind) => (kind === 'fx' || kind === 'motion' ? 'live' : kind === 'app' ? 'app' : 'still');

const browser = await launch();
const out = {};
let big = 0;
async function shoot(item) {
  const shape = SHAPES[shapeOf(item.kind)];
  const live = shapeOf(item.kind) === 'live';
  const page = await browser.newPage({ viewport: { width: shape.view[0], height: shape.view[1] }, deviceScaleFactor: shape.scale, reducedMotion: live ? 'no-preference' : 'reduce' });
  const modules = new Set();
  page.on('request', (r) => { const u = new URL(r.url()); if (/\.m?js$/.test(u.pathname) && u.pathname !== '/') modules.add(u.pathname.slice(1) + u.search); });
  await page.goto(`${BASE}/${item.slug}.html?${shape.query}`);
  await page.evaluate(() => document.fonts.ready);
  if (live) { await page.waitForLoadState('networkidle'); await page.waitForTimeout(1700); }
  const png = await page.screenshot({ type: 'png' });
  await page.close();
  // What the item's own page loads (no ?thumb): the same files.
  let quality = 72;
  let webp = await sharp(png).resize({ width: shape.width }).webp({ quality, effort: 6 }).toBuffer();
  while (webp.length > 40 * 1024 && quality > 40) { quality -= 8; webp = await sharp(png).resize({ width: shape.width }).webp({ quality, effort: 6 }).toBuffer(); }
  // Fine detail (hair-thin lines, dense dots) can stay large at any quality:
  // then a smaller picture, still sharper than the card shows it.
  if (webp.length > 60 * 1024) webp = await sharp(png).resize({ width: Math.round(shape.width * 0.78) }).webp({ quality: 56, effort: 6 }).toBuffer();
  if (webp.length > 40 * 1024) big += 1;
  const meta = await sharp(webp).metadata();
  writeFileSync(join(OUT, `${item.slug}.webp`), webp);
  out[item.slug] = { v: createHash('sha256').update(webp).digest('hex').slice(0, 10), w: meta.width, h: meta.height, ...(live ? { modules: [...modules].sort() } : {}) };
}
let next = 0;
await Promise.all(Array.from({ length: 6 }, async () => { while (next < ALL_ITEMS.length) await shoot(ALL_ITEMS[next++]); }));
server.close();
await browser.close();
const sorted = Object.fromEntries(Object.keys(out).sort().map((k) => [k, out[k]]));
writeFileSync(join(WEB, 'lib/library/posters.json'), `${JSON.stringify(sorted, null, 1)}\n`);
const sizes = Object.keys(out).map((s) => readFileSync(join(OUT, `${s}.webp`)).length);
console.log(`posters: ${sizes.length} pictures, ${Math.round(sizes.reduce((a, b) => a + b, 0) / 1024)} KB in all, largest ${Math.round(Math.max(...sizes) / 1024)} KB, ${big} over 40 KB`);
