import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import JSZip from 'jszip';
import { buildLogoKit } from './kit.js';
import { buildPack } from './pack.js';
import { runPackJob, summaryOf } from './job.js';
import { ASSET_PACK_CREDITS, assetsAllowed, packDelivered } from './cost.js';
import { isSafePackPath, packContentType, readPackFile, readPackManifest, readPackZip, sweepPacks, writePack } from './store.js';
import { deriveAlpha, decodeRgba, survivalCurve, traceRaster } from './raster.js';
import { minimumSize } from '../../../src/assets/clear-space.js';

const LOGO_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 60"><rect width="200" height="60" fill="none"/><path fill="#6c47ff" d="M0 60 22 0l22 60h-9L22 18 9 60z"/><path fill="#111" d="M60 0h14v60H60zM90 0h60v14H104v10h38v14h-38v22H90z"/></svg>';
const ICON = (d) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;

const flatPng = () => sharp(Buffer.from(LOGO_SVG), { density: 288 }).png().toBuffer();

test('a flat raster logo is traced into a vector that covers the same pixels', async () => {
  const t = await traceRaster(await flatPng());
  assert.equal(t.ok, true, t.reason);
  assert.ok(t.iou >= 0.9, `iou ${t.iou}`);
  assert.deepEqual([...t.colors].sort(), ['#111111', '#6c47ff']);
  assert.match(t.svg, /viewBox=/);
  assert.doesNotMatch(t.svg, /opacity|stroke|rgb\(/);
});

test('photos, tiny images and unreadable bytes stay raster', async () => {
  const noise = Buffer.alloc(200 * 200 * 3);
  for (let i = 0; i < noise.length; i++) noise[i] = (i * 2654435761) >>> 24;
  const photo = await sharp(noise, { raw: { width: 200, height: 200, channels: 3 } }).png().toBuffer();
  const p = await traceRaster(photo);
  assert.equal(p.ok, false);
  assert.match(p.reason, /busy_background|too_many_colours|no_ink/);
  const tiny = await sharp({ create: { width: 20, height: 20, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).png().toBuffer();
  assert.equal((await traceRaster(tiny)).reason, 'too_small');
  assert.equal((await traceRaster(Buffer.from('not an image'))).reason, 'unreadable');
});

test('a flat background is keyed out; a busy one is not', async () => {
  const onWhite = await sharp({ create: { width: 100, height: 60, channels: 3, background: '#ffffff' } })
    .composite([{ input: await sharp({ create: { width: 40, height: 20, channels: 3, background: '#cc0000' } }).png().toBuffer(), left: 30, top: 20 }]).png().toBuffer();
  const img = await decodeRgba(onWhite);
  const der = deriveAlpha(img);
  assert.equal(der.keyed, true);
  assert.equal(der.alpha[30 * 100 + 50], 255);
  assert.equal(der.alpha[0], 0);
});

test('thin strokes need a bigger size than a heavy mark', async () => {
  const heavy = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="45"/></svg>';
  const thin = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M5 30h90M5 50h90M5 70h90" stroke="#000" stroke-width="1.5" fill="none"/></svg>';
  const a = minimumSize({ width: 100, height: 100, survival: await survivalCurve({ svg: heavy }) });
  const b = minimumSize({ width: 100, height: 100, survival: await survivalCurve({ svg: thin }) });
  assert.ok(a.width <= 24, `heavy ${a.width}`);
  assert.ok(b.width > a.width, `thin ${b.width} vs heavy ${a.width}`);
  assert.equal(b.basis, 'measured');
});

const brand = { hex: '#6c47ff', source: 'meta theme-color' };

test('logo kit from an SVG: tight master, mono, reversed, on-brand, PNGs, sheet', async () => {
  const kit = await buildLogoKit({
    host: 'acme.test', generatedAt: '2026-11-03T00:00:00Z', brand,
    primary: { svg: LOGO_SVG, rect: { w: 150, h: 45 }, observed: { top: 40, right: 60, bottom: 160, left: 160, min: 40, open: {} } },
    dark: { svg: LOGO_SVG.replace('#111', '#fff'), how: 'the same logo repainted by the page in dark mode' },
  });
  assert.equal(kit.ok, true);
  const names = kit.files.map((f) => f.path);
  for (const n of ['logo.svg', 'logo-mono-black.svg', 'logo-mono-white.svg', 'logo-on-brand.svg', 'logo-512.png', 'logo-dark-site.svg', 'logo-usage-sheet.html', 'clear-space.json']) {
    assert.ok(names.includes(`logo-kit/${n}`), `${n} in ${names.join(', ')}`);
  }
  const mono = kit.files.find((f) => f.path.endsWith('mono-black.svg')).data;
  assert.doesNotMatch(mono, /#6c47ff|#111/);
  const plate = kit.files.find((f) => f.path.endsWith('on-brand.svg')).data;
  assert.match(plate, /fill="#6c47ff"/);
  assert.equal(kit.kit.source, 'svg');
  // 150 px wide, drawn 2.5:1: a wordmark, so x is half the height (30).
  assert.equal(kit.kit.clearSpace.kind, 'wordmark');
  assert.equal(kit.kit.clearSpace.unit, 30);
  assert.equal(kit.kit.clearSpace.honoured, true);
  assert.equal(kit.kit.minimumSize.basis, 'measured');
  const png = kit.files.find((f) => f.path.endsWith('logo-512.png')).data;
  assert.equal((await sharp(png).metadata()).width, 512);
  // The sheet is inert and complete.
  assert.doesNotMatch(kit.sheetHtml, /<script|onerror=/i);
  assert.match(kit.sheetHtml, /Content-Security-Policy/);
  assert.match(kit.sheetHtml, /Keep 30px \(x\) free on every side/);
  assert.match(kit.sheetHtml, /acme\.test/);
  assert.match(kit.sheetHtml, /dark mode/);
});

test('logo kit from a flat raster: traced, source kept, honest note', async () => {
  const kit = await buildLogoKit({ host: 'acme.test', brand, primary: { bytes: await flatPng(), pixels: { w: 600, h: 180 }, rect: { w: 150, h: 45 } } });
  assert.equal(kit.ok, true);
  assert.equal(kit.kit.vectorised, true);
  assert.ok(kit.files.some((f) => f.path === 'logo-kit/logo-source.png'));
  assert.ok(kit.files.some((f) => f.path === 'logo-kit/logo.svg'));
  assert.match(kit.kit.notes.join(' '), /Vectorised from a raster/);
  assert.match(kit.sheetHtml, /trace of it/);
});

test('logo kit from a raster that cannot be traced keeps the raster and says so', async () => {
  const noise = Buffer.alloc(120 * 60 * 3);
  for (let i = 0; i < noise.length; i++) noise[i] = (i * 2654435761) >>> 24;
  const photo = await sharp(noise, { raw: { width: 120, height: 60, channels: 3 } }).png().toBuffer();
  const kit = await buildLogoKit({ host: 'acme.test', brand, primary: { bytes: photo, rect: { w: 120, h: 60 } } });
  assert.equal(kit.ok, true);
  assert.equal(kit.kit.source, 'raster');
  assert.equal(kit.kit.minimumSize.basis, 'estimated');
  assert.match(kit.kit.notes.join(' '), /Kept as a raster/);
  assert.ok(!kit.files.some((f) => f.path.endsWith('mono-black.png')));
});

test('no usable logo gives no kit', async () => {
  assert.equal((await buildLogoKit({ host: 'x', brand, primary: null })).ok, false);
  assert.equal((await buildLogoKit({ host: 'x', brand, primary: { svg: '<svg><script>1</script></svg>' } })).ok, false);
});

// ---- the pack ----

const collection = (extra = {}) => ({
  url: 'https://acme.test/', page: { host: 'acme.test', title: 'Acme', siteName: 'Acme' },
  icons: [
    { svg: ICON('M20 6 9 17l-5-5'), source: 'inline', rect: { w: 16, h: 16 } },
    { svg: ICON('M20 6L9 17L4 12'), source: 'inline', rect: { w: 20, h: 20 } },
    { svg: ICON('M18 6 6 18M6 6l12 12'), source: 'sprite' },
    { svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z"/></svg>', source: 'css' },
  ],
  logos: { primary: { id: 'logo1', kind: 'svg', svg: LOGO_SVG, rect: { w: 150, h: 45 }, zone: 'header', tone: 'colour' }, dark: null, alternates: [], notes: [] },
  brand: { colorHints: [{ source: 'meta.theme-color', hex: '#6c47ff' }], manifest: null },
  files: [
    { role: 'favicon', url: 'https://acme.test/favicon.ico', type: 'image/x-icon', ext: 'ico', width: 32, height: 32, size: 4, buffer: Buffer.from([0, 0, 1, 0]) },
    { role: 'og-image', url: 'https://acme.test/og.png', type: 'image/png', ext: 'png', width: 1200, height: 630, size: 4, buffer: Buffer.from('png!') },
  ],
  images: [{ tag: 'img', w: 640, h: 360, radius: 12, fit: 'cover', filter: 'none', blend: 'normal', overlay: null, svgFilter: null, top: 500, inHeader: false }],
  caps: { fetches: 7, bytes: 1234, navFallbacks: 0 }, skipped: [],
  ...extra,
});

test('a pack: icons deduped and matched, sprite, logos, favicons, social, kit, manifest, zip', async () => {
  const { manifest, zip, sheetHtml } = await buildPack(collection(), { host: 'acme.test', now: Date.parse('2026-11-03T10:00:00Z') });
  assert.equal(manifest.counts.iconsFound, 4);
  assert.equal(manifest.counts.icons, 3);
  assert.equal(manifest.icons[0].uses, 2);
  assert.equal(manifest.icons[0].match.library, 'lucide');
  assert.equal(manifest.icons[0].name, 'check');
  assert.equal(manifest.iconStyle.mode, 'stroke');
  assert.ok(manifest.library.sets.lucide.license);
  assert.ok(sheetHtml.includes('Logo usage'));

  const z = await JSZip.loadAsync(zip);
  const paths = Object.keys(z.files);
  for (const p of ['README.txt', 'manifest.json', 'icons/sprite.svg', 'icons/svg/check.svg', 'logos/primary-header.svg', 'favicons/favicon-32x32.ico', 'social/og-image-1200x630.png', 'logo-kit/logo-usage-sheet.html']) {
    assert.ok(paths.includes(p), `${p} in zip`);
  }
  assert.ok(manifest.fileList.some((f) => f.path === 'icons/svg/check.svg'));
  const inner = JSON.parse(await z.file('manifest.json').async('string'));
  assert.equal(inner.icons[0].svg, undefined, 'the zip manifest does not repeat every icon\'s markup');
  assert.equal(manifest.zip.dropped, 0);
});

test('the zip respects its file and size caps', async () => {
  const { manifest, zip } = await buildPack(collection(), { host: 'acme.test', limits: { zipFiles: 5 } });
  const z = await JSZip.loadAsync(zip);
  assert.ok(Object.values(z.files).filter((f) => !f.dir).length <= 7);
  assert.ok(manifest.zip.dropped > 0);
  const small = await buildPack(collection(), { host: 'acme.test', limits: { zipBytes: 3000 } });
  assert.ok(small.manifest.zip.bytes <= 3000);
  assert.ok(small.manifest.zip.dropped > 0);
});

test('a page with nothing in it is not delivered', async () => {
  const { manifest } = await buildPack({ url: 'https://empty.test/', page: { host: 'empty.test' }, icons: [], logos: {}, files: [], images: [] }, { host: 'empty.test' });
  assert.equal(packDelivered(manifest), false);
  assert.equal(packDelivered(null), false);
});

test('icons beyond the cap are counted as dropped', async () => {
  const many = Array.from({ length: 12 }, (_, i) => ({ svg: ICON(`M0 0h${i + 2}v${i + 2}z`) }));
  const { manifest } = await buildPack(collection({ icons: many }), { host: 'acme.test', limits: { icons: 5 } });
  assert.equal(manifest.counts.icons, 5);
  assert.equal(manifest.counts.iconsDropped, 7);
});

// ---- cost, job, store ----

test('credits: about 2 per pack, Pro only', () => {
  assert.equal(ASSET_PACK_CREDITS, 2);
  assert.equal(assetsAllowed({ plan: 'free' }), false);
  assert.equal(assetsAllowed({ plan: 'pro' }), true);
  assert.equal(assetsAllowed(null), false);
});

test('the job stores a delivered pack, skips an empty one and flags a store failure', async () => {
  const stored = [];
  const base = { url: 'https://acme.test/', projectId: 'p', host: 'acme.test', collect: async () => ({}), store: async (id, v) => { stored.push([id, v.manifest.host]); return { stored: true }; } };
  const full = await runPackJob({ ...base, build: async () => ({ manifest: { host: 'acme.test', counts: { icons: 2 } }, zip: Buffer.from('z') }) });
  assert.equal(full.delivered, true);
  assert.deepEqual(stored, [['p', 'acme.test']]);

  const empty = await runPackJob({ ...base, build: async () => ({ manifest: { counts: { icons: 0, logos: 0, files: 0 } }, zip: Buffer.from('z') }) });
  assert.equal(empty.delivered, false);
  assert.equal(stored.length, 1, 'nothing stored for an empty pack');

  await assert.rejects(() => runPackJob({ ...base, store: async () => { throw new Error('disk full'); }, build: async () => ({ manifest: { counts: { icons: 1 } }, zip: Buffer.from('z') }) }), (e) => e.code === 'store_failed');
  await assert.rejects(() => runPackJob({ ...base, collect: async () => { throw new Error('unreachable'); } }), /unreachable/);
  assert.equal(summaryOf({ generatedAt: 'x', host: 'h', counts: { icons: 1 }, library: { verdict: { library: 'lucide' } }, zip: {} }).library.library, 'lucide');
});

test('the store keeps one pack per project, reads single files safely and expires old ones', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dl-assets-'));
  const prev = process.env.DATA_DIR;
  process.env.DATA_DIR = dir;
  try {
    const id = '11111111-2222-3333-4444-555555555555';
    const z = new JSZip();
    z.file('icons/svg/check.svg', '<svg/>');
    z.file('logo-kit/logo-usage-sheet.html', '<html/>');
    const zip = await z.generateAsync({ type: 'nodebuffer' });
    assert.deepEqual(await writePack(id, { manifest: { host: 'a', fileList: [] }, zip }), { stored: true });
    assert.equal((await readPackManifest(id)).host, 'a');
    assert.ok((await readPackZip(id)).length > 0);
    const f = await readPackFile(id, 'icons/svg/check.svg');
    assert.equal(f.type, 'image/svg+xml');
    assert.equal(f.buffer.toString(), '<svg/>');
    assert.equal((await readPackFile(id, 'logo-kit/logo-usage-sheet.html')).type, 'text/html; charset=utf-8');
    assert.equal(await readPackFile(id, '../manifest.json.gz'), null);
    assert.equal(await readPackFile(id, 'icons/svg/missing.svg'), null);
    assert.equal(await readPackManifest('22222222-2222-3333-4444-555555555555'), null);
    assert.equal(await readPackManifest(id, { now: Date.now() + 91 * 24 * 3600 * 1000 }), null, 'expired');
    assert.equal(await sweepPacks(dir, { now: Date.now() + 91 * 24 * 3600 * 1000 }), 1);
    assert.equal(await readPackZip(id), null);
    await assert.rejects(() => readPackManifest("not-a-uuid"));
  } finally {
    if (prev === undefined) delete process.env.DATA_DIR; else process.env.DATA_DIR = prev;
    await rm(dir, { recursive: true, force: true });
  }
});

test('pack paths: only the pack folders and plain names', () => {
  assert.equal(isSafePackPath('icons/svg/check.svg'), true);
  assert.equal(isSafePackPath('logo-kit/logo-usage-sheet.html'), true);
  for (const bad of ['../etc/passwd', 'manifest.json', 'icons/../x', '/icons/a.svg', 'icons//a.svg', 'other/a.svg', '', null]) assert.equal(isSafePackPath(bad), false, String(bad));
  assert.equal(packContentType('a.png'), 'image/png');
  assert.equal(packContentType('a.unknown'), 'application/octet-stream');
});
