import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { PNG } from 'pngjs';
import { collectAssets, createBudget, createFetcher, decodeDataUrl } from '../src/assets/collect.js';
import { classifyLogos } from '../src/assets/logo-variants.js';
import { dedupeIcons } from '../src/assets/icon-set.js';
import { summarizeImageTreatment, detectDuotone, radiusClass, ratioLabel } from '../src/assets/image-treatment.js';

function png(w, h, rgba = [200, 160, 120, 255]) {
  const p = new PNG({ width: w, height: h });
  for (let i = 0; i < w * h; i++) p.data.set(rgba, i * 4);
  return PNG.sync.write(p);
}

const LUCIDE_CHECK = '<path d="M20 6 9 17l-5-5"/>';
const PAGE = `<!doctype html><html lang="en"><head><title>Acme</title>
<meta property="og:image" content="/og.png"><meta property="og:site_name" content="Acme">
<meta name="theme-color" content="#6c47ff">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple.png" sizes="180x180">
<link rel="manifest" href="/site.webmanifest">
<style>
 body{margin:0;font:16px system-ui;background:#fff;color:#111}
 header{display:flex;align-items:center;gap:40px;padding:20px 60px}
 .brand{fill:#111} @media (prefers-color-scheme: dark){ body{background:#111;color:#eee} .brand{fill:#fff} }
 .ic{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
 .star{display:inline-block;width:20px;height:20px;background:url(/icons/star.svg) no-repeat center/contain}
 .card{border-radius:12px;filter:grayscale(1);object-fit:cover;display:block}
 .wrap{position:relative;width:320px;height:200px;margin:24px 60px}
 .wrap::after{content:"";position:absolute;inset:0;background:linear-gradient(transparent,rgba(0,0,0,.5));border-radius:12px}
 .avatar{border-radius:50%;width:48px;height:48px}
 footer{padding:40px 60px}
</style></head><body>
<svg width="0" height="0" style="position:absolute"><symbol id="sym-bell" viewBox="0 0 24 24"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/></symbol></svg>
<header>
  <a href="/" aria-label="Acme home"><svg class="logo brand" width="120" height="32" viewBox="0 0 120 32"><path d="M0 32 14 0l14 32h-6L14 10 6 32zM40 0h8v32h-8zM60 0h30v8H68v6h20v8H68v10h-8z"/></svg></a>
  <nav><button aria-label="Search"><svg class="ic" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg></button>
  <button aria-label="Done"><svg class="ic" viewBox="0 0 24 24">${LUCIDE_CHECK}</svg></button>
  <button aria-label="Done again"><svg class="ic" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg></button>
  <svg class="ic" viewBox="0 0 24 24"><use href="#sym-bell"/></svg>
  <svg class="ic" viewBox="0 0 24 24"><use href="/sprite.svg#heart"/></svg>
  <img src="/icons/x.svg" width="20" height="20" alt="close"><span class="star"></span>
  <img src="/blocked/secret.svg" width="20" height="20" alt="blocked"></nav>
</header>
<div class="wrap"><img class="card" src="/hero.png" width="320" height="200" alt="hero"></div>
<img class="avatar" src="/avatar.png" alt="a">
<footer><img class="footer-logo" src="/logo-white.svg" alt="Acme logo" width="120" height="32"></footer>
</body></html>`;

const files = {
  '/': ['text/html', PAGE],
  '/favicon.svg': ['image/svg+xml', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#6c47ff"/></svg>'],
  '/apple.png': ['image/png', png(180, 180)],
  '/og.png': ['image/png', png(1200, 630)],
  '/hero.png': ['image/png', png(640, 400)],
  '/avatar.png': ['image/png', png(96, 96)],
  '/site.webmanifest': ['application/manifest+json', JSON.stringify({ name: 'Acme', theme_color: '#6c47ff', icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }] })],
  '/icon-192.png': ['image/png', png(192, 192)],
  '/sprite.svg': ['image/svg+xml', '<svg xmlns="http://www.w3.org/2000/svg"><symbol id="heart" viewBox="0 0 24 24"><path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 6-8 11-8 11z"/></symbol></svg>'],
  '/icons/x.svg': ['image/svg+xml', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>'],
  '/icons/star.svg': ['image/svg+xml', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z"/></svg>'],
  '/logo-white.svg': ['image/svg+xml', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 32"><path fill="#ffffff" d="M0 32 14 0l14 32h-6L14 10 6 32zM40 0h8v32h-8zM60 0h30v8H68v6h20v8H68v10h-8z"/></svg>'],
};

let server;
let base;
const hits = [];
before(async () => {
  server = http.createServer((req, res) => {
    hits.push(req.url);
    const f = files[req.url.split('?')[0]];
    if (!f) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': f[0], 'access-control-allow-origin': '*' });
    res.end(f[1]);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => new Promise((r) => server.close(r)));

const guard = async (u) => !u.includes('/blocked/');

test('collects icons, logos, favicons, app icons, OG and image measurements through the guarded page', async () => {
  hits.length = 0;
  const c = await collectAssets(`${base}/`, { requestGuard: guard });

  // icons: inline x3 (search, check, check as polyline), sprite (inline + external), img svg, css background
  const out = dedupeIcons(c.icons);
  assert.ok(out.unique >= 6, `unique icons ${out.unique}`);
  const check = out.icons.find((i) => i.uses === 2);
  assert.ok(check, 'the check written two ways is one icon used twice');
  assert.ok(c.icons.some((i) => i.source === 'sprite' && /M6 8a6 6/.test(i.svg)), 'inline sprite symbol');
  assert.ok(c.icons.some((i) => i.source === 'sprite' && /M12 21s-8-5/.test(i.svg)), 'external sprite symbol');
  assert.ok(c.icons.some((i) => i.source === 'css' && /M12 2l3 7/.test(i.svg)), 'css background svg');
  // Paint from the page CSS is written onto the file.
  const search = c.icons.find((i) => /circle/.test(i.svg) && i.source === 'inline');
  assert.match(search.svg, /stroke="currentColor"/);
  assert.match(search.svg, /stroke-width="2"/);

  // logos
  assert.equal(c.logos.primary.kind, 'svg');
  assert.equal(c.logos.primary.role, 'primary');
  assert.equal(c.logos.primary.tone, 'dark');
  assert.ok(c.logos.dark, 'a dark variant was found');
  assert.equal(c.logos.dark.tone, 'light');

  // favicons and friends
  const roles = c.files.map((f) => f.role).sort();
  assert.deepEqual(roles, ['app-icon', 'apple-touch-icon', 'favicon', 'favicon-svg', 'og-image'].sort().filter((r) => roles.includes(r)));
  for (const r of ['apple-touch-icon', 'og-image', 'app-icon']) assert.ok(roles.includes(r), `${r} fetched`);
  const og = c.files.find((f) => f.role === 'og-image');
  assert.deepEqual([og.width, og.height], [1200, 630]);
  assert.equal(c.brand.manifest.name, 'Acme');

  // images
  const hero = c.images.find((i) => /hero\.png/.test(i.src));
  assert.equal(hero.radius, 12);
  assert.match(hero.filter, /grayscale/);
  assert.ok(hero.overlay, 'gradient overlay found on the wrapper');
  const avatar = c.images.find((i) => /avatar/.test(i.src));
  assert.equal(avatar.radius, 24, 'a 50% radius is read as pixels');
  assert.equal(c.images.some((i) => /secret/.test(i.src)), false, 'icons are not image samples');

  // the guard blocked the secret file, and the server never saw it
  assert.ok(!hits.some((h) => h.includes('/blocked/')));
  assert.ok(c.skipped.some((s) => s.url.includes('/blocked/')));

  // all of it counted
  assert.ok(c.caps.fetches > 5 && c.caps.fetches <= c.caps.limits.fetches);
  assert.ok(c.caps.bytes > 0);
});

test('the fetch cap stops collection instead of fetching on', async () => {
  const c = await collectAssets(`${base}/`, { requestGuard: guard, limits: { fetches: 3 } });
  assert.ok(c.caps.fetches <= 3);
  assert.ok(c.skipped.some((s) => s.reason === 'fetch_cap'));
});

test('a page that cannot be reached fails instead of returning an empty pack', async () => {
  await assert.rejects(() => collectAssets('http://127.0.0.1:9/', { requestGuard: guard, limits: { collectMs: 20_000 } }));
});

// ---- pure parts ----

test('data URLs are decoded locally and size-capped', () => {
  const r = decodeDataUrl('data:image/svg+xml;base64,' + Buffer.from('<svg/>').toString('base64'), 100);
  assert.equal(r.buffer.toString(), '<svg/>');
  assert.equal(decodeDataUrl('data:image/svg+xml,%3Csvg%2F%3E', 100).buffer.toString(), '<svg/>');
  assert.equal(decodeDataUrl('data:text/plain;base64,' + Buffer.alloc(500).toString('base64'), 100), null);
  assert.equal(decodeDataUrl('nope', 100), null);
});

test('the fetcher counts fetches, refuses past the cap and never fetches the same URL twice', async () => {
  let calls = 0;
  const page = { evaluate: async () => { calls++; return { ok: true, status: 200, type: 'image/png', b64: Buffer.from('abc').toString('base64') }; } };
  const budget = createBudget({ ...{ fetches: 2, totalBytes: 100, svgFetches: 5, navFallbacks: 0, fetchMs: 100, fetchBytes: 50 } });
  const f = createFetcher(page, {}, budget, budget.limits);
  assert.ok(await f('https://a.test/1.png'));
  assert.ok(await f('https://a.test/1.png'));
  assert.ok(await f('https://a.test/2.png'));
  assert.equal(await f('https://a.test/3.png'), null);
  assert.equal(calls, 2);
  assert.equal(budget.fetches, 2);
  assert.equal(budget.bytes, 6);
  assert.deepEqual(budget.skipped.map((s) => s.reason), ['fetch_cap']);
  assert.equal(await f('ftp://a.test/x'), null);
  assert.equal(budget.skipped.at(-1).reason, 'scheme');
});

test('a CORS-blocked fetch falls back to a guarded navigation, a limited number of times', async () => {
  const page = { evaluate: async () => ({ ok: false, reason: 'fetch_failed', cors: true }) };
  let navs = 0;
  const context = { newPage: async () => ({ goto: async () => { navs++; return { ok: () => true, status: () => 200, headers: () => ({ 'content-type': 'image/png' }), body: async () => Buffer.from('png') }; }, close: async () => {} }) };
  const budget = createBudget({ fetches: 10, totalBytes: 1000, svgFetches: 5, navFallbacks: 1, fetchMs: 100, fetchBytes: 50 });
  const f = createFetcher(page, context, budget, budget.limits);
  assert.ok(await f('https://cdn.test/a.png'));
  assert.equal(await f('https://cdn.test/b.png'), null, 'second fallback is over the limit');
  assert.equal(navs, 1);
});

// ---- logo variants ----

const cand = (o) => ({ id: o.id, kind: 'svg', svg: `<svg>${o.id}</svg>`, tone: 'dark', rect: { x: 0, y: 0, w: 120, h: 32 }, zone: 'header', score: 6, inHomeLink: true, domPath: 'header:1>a:1>svg:1', visible: { light: true, dark: true }, ...o });

test('logo variants: a candidate that shows only in dark mode is the dark variant', () => {
  const r = classifyLogos([
    cand({ id: 'a', tone: 'dark' }),
    cand({ id: 'b', tone: 'light', domPath: 'header:1>a:1>svg:2', visible: { light: false, dark: true } }),
  ]);
  assert.equal(r.primary.id, 'a');
  assert.equal(r.dark.id, 'b');
  assert.match(r.dark.how, /dark mode/);
});

test('logo variants: the same logo repainted in dark mode', () => {
  const r = classifyLogos([cand({ id: 'a', darkSvg: '<svg>white</svg>' })]);
  assert.equal(r.dark.svg, '<svg>white</svg>');
  assert.match(r.dark.how, /repainted/);
});

test('logo variants: a light-toned sibling is the dark-mode logo even when the file names say otherwise', () => {
  const r = classifyLogos([
    cand({ id: 'a', tone: 'dark', src: '/logo-dark.svg', domPath: 'footer:1>div:1>svg:1', zone: 'footer', score: 4, visible: { light: true, dark: true } }),
    cand({ id: 'b', tone: 'light', src: '/logo-light.svg', domPath: 'header:1>a:1>svg:3', score: 3, visible: { light: true, dark: true } }),
  ]);
  assert.equal(r.primary.id, 'b', 'header wins as primary');
  assert.equal(r.dark, null, 'primary is already light, so nothing lighter is needed');
});

test('logo variants: no variant, identical copies merged, nothing found', () => {
  const r = classifyLogos([cand({ id: 'a' }), cand({ id: 'a', zone: 'footer', score: 3, domPath: 'footer:1>svg:1' })]);
  assert.equal(r.dark, null);
  assert.equal(r.alternates.length, 0);
  assert.match(r.notes[0], /reversed/);
  assert.equal(classifyLogos([]).primary, null);
  assert.equal(classifyLogos([{ id: 'x' }]).primary, null);
});

// ---- image treatment ----

const img = (o) => ({ tag: 'img', w: 320, h: 200, radius: 0, fit: 'cover', filter: 'none', blend: 'normal', overlay: null, svgFilter: null, top: 400, inHeader: false, ...o });

test('image treatment: ratios, radii, filters and overlays', () => {
  const s = summarizeImageTreatment([
    img({ w: 640, h: 360, radius: 12 }), img({ w: 640, h: 362, radius: 12 }), img({ w: 320, h: 200, radius: 12, filter: 'grayscale(1) contrast(1.1)' }),
    img({ w: 48, h: 48, radius: 24, fit: 'cover' }), img({ w: 600, h: 300, radius: 12, overlay: { background: 'linear-gradient(transparent, rgba(0,0,0,.5))', blend: 'normal' } }),
  ]);
  assert.equal(s.count, 5);
  assert.equal(s.dominantRatio, '16:9');
  assert.equal(s.aspectRatios[0].count, 2);
  assert.equal(s.radiusProfile, 'rounded');
  assert.equal(s.typicalRadius, 12);
  assert.equal(s.circles, 1);
  assert.equal(s.roles.avatar, 1);
  assert.deepEqual(s.filters.map((f) => f.filter), ['grayscale', 'contrast']);
  assert.equal(s.grayscale.count, 1);
  assert.equal(s.overlays.count, 1);
  assert.match(s.guidance, /16:9/);
  assert.match(s.guidance, /rounded corners \(about 12px\)/);
  assert.equal(summarizeImageTreatment([]).count, 0);
});

test('image treatment: ratio labels and radius classes', () => {
  assert.equal(ratioLabel(1920, 1080), '16:9');
  assert.equal(ratioLabel(400, 400), '1:1');
  assert.equal(ratioLabel(300, 400), '3:4');
  assert.equal(ratioLabel(1000, 400), '2.5:1');
  assert.equal(ratioLabel(0, 10), null);
  assert.equal(radiusClass(0, 100, 100), 'square');
  assert.equal(radiusClass(3, 100, 100), 'subtle');
  assert.equal(radiusClass(4, 100, 100), 'soft');
  assert.equal(radiusClass(8, 100, 100), 'soft');
  assert.equal(radiusClass(16, 100, 100), 'rounded');
  assert.equal(radiusClass(40, 400, 400), 'large');
  assert.equal(radiusClass(50, 100, 100), 'circle');
});

test('duotone: an SVG colour-table filter, or greyscale under a blend layer', () => {
  assert.equal(detectDuotone([img({})]).detected, false);
  const svg = detectDuotone([img({ filter: 'url(#duo)', svgFilter: { id: 'duo', found: true, duotone: true, tableR: '0.1 0.9', tableB: '0.4 0.2' } })]);
  assert.equal(svg.detected, true);
  assert.equal(svg.confidence, 'high');
  const layered = [1, 2].map(() => img({ filter: 'grayscale(1)', overlay: { background: 'rgb(108, 71, 255)', blend: 'multiply' } }));
  const d = detectDuotone(layered);
  assert.equal(d.detected, true);
  assert.equal(d.confidence, 'medium');
  assert.deepEqual(d.colors, ['#6c47ff']);
  assert.equal(detectDuotone(layered.slice(0, 1)).detected, false, 'one greyscale+blend image is not a pattern');
});

// ---- logo ownership, from candidates captured on real sites (2026-11-03) ----

test('logo variants: customer walls, promo tiles and buttons drawn as svg are not the brand logo', () => {
  const c = (o) => ({ kind: 'svg', svg: `<svg>${o.id}</svg>`, tone: 'unknown', rect: { x: 0, y: 0, w: 142, h: 34 }, visible: { light: true, dark: true }, score: 4, inHomeLink: false, ...o });
  // stripe.com: the wordmark links to the locale's home page, a sign-in button
  // is an svg in the header, and a carousel shows customers.
  const stripe = classifyLogos([
    c({ id: 's1', zone: 'header', score: 9, rect: { x: 0, y: 0, w: 60, h: 25 }, hint: 'hds-link navigation-menu-home-link hds-navigation-menu', domPath: 'header:1>a:1>svg:1' }),
    c({ id: 's4', zone: 'header', hint: 'navigation-item__sign-in__mask hds-button navigation-cta-button', domPath: 'header:1>a:3>svg:1' }),
    c({ id: 's5', zone: 'main', hint: 'hds-link logo-carousel__item openai', domPath: 'main:1>a:1>svg:1' }),
    c({ id: 's6', zone: 'main', hint: 'hds-link logo-carousel__item amazon', domPath: 'main:1>a:2>svg:1' }),
  ], { site: 'stripe.com' });
  assert.equal(stripe.primary.id, 's1');
  assert.deepEqual(stripe.alternates.map((a) => a.id), []);
  assert.equal(stripe.foreign, 3);
  assert.match(stripe.notes.join(' '), /Left out 3/);

  // apple.com: promo tiles carry "logo-image" and the site word; the apple itself is in the home link.
  const apple = classifyLogos([
    c({ id: 'a1', kind: 'img', svg: undefined, bytes: Buffer.from('a'), zone: 'main', score: 6, hint: 'headline tile-headline logo-image tile-copy-wrapper /v/homepage/images/logos/apple-watch-series-12/a/promo_logo', domPath: 'main:1>img:1' }),
    c({ id: 'a2', zone: 'nav', score: 7, inHomeLink: true, rect: { x: 0, y: 0, w: 14, h: 44 }, hint: 'globalnav-image-regular globalnav-link-image globalnav-link globalnav-link-apple apple', domPath: 'nav:1>a:1>svg:1' }),
  ], { site: 'www.apple.com' });
  assert.equal(apple.primary.id, 'a2');

  // linear.app: the header logo uses currentColor; a light-toned customer logo in
  // the page body is not its dark variant.
  const linear = classifyLogos([
    c({ id: 'l1', zone: 'header', score: 9, tone: 'adaptive', rect: { x: 0, y: 0, w: 88, h: 22 }, hint: 'tztsqg_logolink linear', domPath: 'header:1>a:1>svg:1' }),
    c({ id: 'l4', zone: 'main', tone: 'light', rect: { x: 0, y: 0, w: 90, h: 19 }, hint: 'mr81zg_item mr81zg_root fzcv4w_inset', domPath: 'main:1>div:4>svg:1' }),
  ], { site: 'linear.app' });
  assert.equal(linear.primary.id, 'l1');
  assert.equal(linear.dark, null);
  assert.match(linear.notes.join(' '), /currentColor/);
});
