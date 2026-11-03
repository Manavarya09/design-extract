// Font identification on shapes captured from real sites (2026-11-03). Each case
// is the fonts block designlang extracted, cut down to what matters, with the
// font bytes replaced by the OFL fixtures in tests/fixtures/fonts.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { identifyFonts, looseKey, isIconFamily, nameTableSummary } from '../src/font-intel/identify.js';
import { fetchFontBytes } from '../src/font-intel/fetch.js';
import { extractFonts } from '../src/extractors/fonts.js';
import { extractTypography } from '../src/extractors/typography.js';

const dir = join(dirname(fileURLToPath(import.meta.url)), 'fixtures', 'fonts');
const load = (name) => readFileSync(join(dir, name));
const geist = load('Geist-latin-variable.woff2');
const geistMono = load('GeistMono-latin-variable.woff2');
const interTight = load('InterTight-Regular.subset.ttf');

const serveMap = (map) => async (url) => (map[url] ? { ok: true, bytes: map[url] } : { ok: false, reason: 'http_404' });

test('looseKey: CSS names, name-table names and hashed file names of one family agree', () => {
  assert.equal(looseKey('sohne-var'), looseKey('Söhne VF'));
  assert.equal(looseKey('Söhne VF'), looseKey('Sohne.cb178166.woff2'));
  assert.equal(looseKey('SourceCodePro'), looseKey('SourceCodePro-Medium.f5ba3e6a.woff2'));
  assert.equal(looseKey('Geist'), looseKey('Geist_Variable-s.p.2wz-lhd5-5z0-.woff2'));
  assert.equal(looseKey('Airbnb Cereal VF'), looseKey('AirbnbCerealVF_W_Wght.8816d9e5c3b6a860636193e36b6ac4e4.woff2'));
  assert.notEqual(looseKey('Mona Sans'), looseKey('Mona Sans Mono'));
});

test('extractFonts: a family seen only in document.fonts is a web font, not a system font (stripe.com)', () => {
  // stripe.com: every stylesheet is cross-origin without CORS, so no @font-face
  // rule is readable; document.fonts still lists the faces.
  const out = extractFonts({
    fontFaces: [], googleFontsLinks: [],
    documentFonts: [{ family: 'sohne-var', weight: '1 1000', style: 'normal', status: 'loaded' }, { family: 'SourceCodePro', weight: '500', style: 'normal', status: 'unloaded' }],
    loadedFiles: ['https://b.stripecdn.com/x/Sohne.cb178166.woff2'],
  });
  assert.deepEqual(out.fonts.map((f) => [f.family, f.source]), [['sohne-var', 'web'], ['SourceCodePro', 'web']]);
  assert.deepEqual(out.systemFonts, []);
});

test('identify: a loaded file is matched to its CSS family by a loose name (stripe.com)', async () => {
  const sohne = 'https://b.stripecdn.com/mkt/media/Sohne.cb178166.woff2';
  const r = await identifyFonts({
    fonts: [{ family: 'sohne-var', source: 'web', weights: ['1 1000'], styles: ['normal'], urls: [] }],
    loadedFiles: [sohne],
  }, { baseUrl: 'https://stripe.com/', fetchBytes: serveMap({ [sohne]: geist }), usedFamilies: [{ name: 'sohne-var', count: 515 }] });
  assert.equal(r.fonts.length, 1, 'one family, not a CSS entry and a "detected" one');
  assert.equal(r.fonts[0].family, 'sohne-var');
  assert.equal(r.fonts[0].nameTable.family, 'Geist');
  assert.equal(r.fonts[0].files[0].analysed, true);
});

test('identify: script subsets fold into their family and the Latin file is read first (spotify.com)', async () => {
  const base = 'https://encore.scdn.co/fonts/';
  const files = { [`${base}SpotifyMixUI-Regular.woff2`]: geist };
  const fonts = [
    ...['Arab', 'Cyrl', 'Grek', 'Hebr', 'Thai'].map((s) => ({ family: `SpotifyMixUI-${s}`, source: 'self-hosted', urls: [`url(${base}SpotifyMixUI-${s}-Regular.woff2)`] })),
    { family: 'SpotifyMixUI', source: 'self-hosted', urls: [`url(${base}SpotifyMixUI-Regular.woff2)`] },
    { family: 'Noto Sans Arabic', source: 'self-hosted', urls: [`url(${base}noto-sans-arabic.woff2)`] },
  ];
  const r = await identifyFonts({ fonts, loadedFiles: [`${base}SpotifyMixUI-Regular.woff2`] }, { fetchBytes: serveMap(files) });
  const mix = r.fonts.find((f) => f.family === 'SpotifyMixUI');
  assert.ok(mix, r.fonts.map((f) => f.family).join());
  assert.equal(mix.subsets.length, 5);
  assert.equal(mix.nameTable.family, 'Geist');
  assert.equal(mix.files.find((f) => f.analysed)?.file, 'SpotifyMixUI-Regular.woff2');
  assert.ok(r.fonts.some((f) => f.family === 'Noto Sans Arabic'), '"Noto Sans Arabic" is a family of its own, not a subset');
});

test('identify: icon fonts and local() fallbacks do not crowd out the text faces (apple.com, vercel.com)', async () => {
  const fonts = [
    ...[100, 200, 300, 400, 500, 600, 700, 800, 900].map((w) => ({ family: `Apple Icons ${w}`, source: 'self-hosted', urls: [`url(https://www.apple.com/i${w}.woff2)`] })),
    { family: 'Apple Legacy Chevron', source: 'self-hosted', urls: ['url(https://www.apple.com/chev.woff2)'] },
    { family: 'GeistSans Fallback', source: 'system', urls: ['local("Arial")'] },
    { family: 'SF Pro Text', source: 'self-hosted', urls: ['url(https://www.apple.com/wss/sf-pro-text_regular.woff2)'] },
  ];
  assert.equal(isIconFamily('Apple Icons 400'), true);
  assert.equal(isIconFamily('SF Pro Icons'), true);
  assert.equal(isIconFamily('SF Pro Text'), false);
  const r = await identifyFonts({ fonts }, { fetchBytes: serveMap({ 'https://www.apple.com/wss/sf-pro-text_regular.woff2': interTight }), usedFamilies: ['SF Pro Text'] });
  assert.deepEqual(r.fonts.map((f) => f.family), ['SF Pro Text']);
  assert.equal(r.iconFonts.length, 10);
  assert.deepEqual(r.fallbacks, ['GeistSans Fallback']);
});

test('identify: CSS families that draw with one file are one font (figma.com, vercel.com Geist Pixel)', async () => {
  const url = 'https://www.figma.com/_next/static/media/7c42ed55a7834032-s.p.woff2';
  const r = await identifyFonts({
    fonts: [
      { family: 'figmaSans', source: 'self-hosted', urls: [`url("${url}") format("woff2")`] },
      { family: 'figmaMono', source: 'self-hosted', urls: [`url("${url}") format("woff2")`] },
      { family: 'PixelSquare', source: 'self-hosted', urls: ['url(https://vercel.com/p/Square.woff2)'] },
      { family: 'PixelGrid', source: 'self-hosted', urls: ['url(https://vercel.com/p/Grid.woff2)'] },
    ],
  }, { fetchBytes: serveMap({ [url]: geist, 'https://vercel.com/p/Square.woff2': geistMono, 'https://vercel.com/p/Grid.woff2': geistMono }) });
  assert.equal(r.fonts.length, 2, r.fonts.map((f) => f.family).join());
  assert.deepEqual(r.fonts[0].cssFamilies, ['figmaSans', 'figmaMono']);
  assert.deepEqual(r.fonts[1].cssFamilies, ['PixelSquare', 'PixelGrid']);
});

test('identify: families the page sets text in are read before unused ones', async () => {
  const fonts = Array.from({ length: 12 }, (_, i) => ({ family: `Unused ${i}`, source: 'self-hosted', urls: [`url(https://x.test/u${i}.woff2)`] }));
  fonts.push({ family: 'Brand Sans', source: 'self-hosted', urls: ['url(https://x.test/brand.woff2)'] });
  const r = await identifyFonts({ fonts }, { fetchBytes: serveMap({ 'https://x.test/brand.woff2': interTight }), usedFamilies: [{ name: 'Brand Sans', count: 200 }] });
  assert.equal(r.fonts[0].family, 'Brand Sans');
  assert.equal(r.fonts[0].nameTable.family, 'Inter Tight');
});

test('identify: a font the hotlink check refuses for the asked-for address is read as its own site (apple.com)', async () => {
  const font = 'https://www.apple.com/wss/fonts/sf-pro-text_regular.woff2';
  const seen = [];
  const fetchBytes = async (url, { referer }) => {
    seen.push(referer);
    return referer === 'https://www.apple.com/' ? { ok: true, bytes: interTight } : { ok: false, reason: 'http_404' };
  };
  const r = await identifyFonts({ fonts: [{ family: 'SF Pro Text', source: 'self-hosted', urls: [`url(${font})`] }] }, { baseUrl: 'https://apple.com', fetchBytes });
  assert.deepEqual(seen, ['https://apple.com', 'https://www.apple.com/']);
  assert.equal(r.fonts[0].nameTable.family, 'Inter Tight');
});

test('fetch: sends the page as Referer and Origin, as a browser does for a font', async () => {
  let headers;
  const server = http.createServer((req, res) => { headers = req.headers; res.writeHead(200); res.end(interTight); });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  try {
    const checker = { check: async () => ({ ok: true, addresses: ['127.0.0.1'] }) };
    const r = await fetchFontBytes(`http://127.0.0.1:${port}/f.ttf`, { checker, extraPorts: [port], referer: 'https://www.apple.com/iphone/?x=1' });
    assert.equal(r.ok, true);
    assert.equal(headers.referer, 'https://www.apple.com/iphone/');
    assert.equal(headers.origin, 'https://www.apple.com');
  } finally { server.close(); }
});

test('name table: a legacy family that carries its weight, and a subset with its names stripped (notion.so, airbnb.com)', () => {
  // Inter 3.19 static files have no typographic family: name ID 1 is "Inter Medium".
  const inter = nameTableSummary({ names: { family: 'Inter Medium', subfamily: 'Regular', manufacturer: 'Rasmus Andersson' }, metrics: { vendorId: 'RSMS' } });
  assert.equal(inter.family, 'Inter');
  assert.equal(inter.subfamily, 'Medium');
  // Airbnb's subset keeps "." for its full name and an empty PostScript name.
  const cereal = nameTableSummary({ names: { family: '.', fullName: '.', postscript: '', manufacturer: 'Dalton Maag Ltd' }, metrics: { vendorId: 'DAMA' } }, 'AirbnbCerealVF_W_Wght.8816d9e5c3b6a860636193e36b6ac4e4.woff2');
  assert.equal(cereal.family, null, 'no name in the file');
  assert.equal(cereal.namesStripped, true);
  assert.equal(cereal.fileName, 'Airbnb Cereal');
  // Source Code Pro as stripe.com subsets it: vendor ADBO is Adobe.
  assert.equal(nameTableSummary({ names: { family: '.' }, metrics: { vendorId: 'ADBO' } }).foundry, 'Adobe');
});

test('typography: each family records the generic its stacks fall back to', () => {
  const el = (fontFamily, tag = 'p') => ({ fontFamily, tag, fontSize: '16px', fontWeight: '400', hasText: true });
  const t = extractTypography([el('"Lyon Text", Georgia, serif'), el('"Lyon Text", Georgia, serif', 'h1'), el('sohne-var, "SF Pro Display", sans-serif'), el('"Berkeley Mono", ui-monospace, monospace', 'code')]);
  const by = Object.fromEntries(t.families.map((f) => [f.name, f.generic]));
  assert.equal(by['Lyon Text'], 'serif');
  assert.equal(by['sohne-var'], 'sans-serif');
  assert.equal(by['Berkeley Mono'], 'monospace');
});

test('variable fonts: widths are read at the instance text renders in, through HVAR (figma.com opsz 38 default)', async () => {
  const { parseFont, normaliseCoords } = await import('../src/font-intel/sfnt.js');
  // Chromium draws this fixture's weighted Latin average at 444.4, 465.5 and 516.6 units
  // for wght 100, 400 and 900 (canvas measureText, 1000px).
  const at = (wght) => parseFont(geist, { instance: { wght } }).metrics;
  assert.equal(at(100).widthAvg, 444);
  assert.equal(at(400).widthAvg, 466);
  assert.equal(at(900).widthAvg, 517);
  assert.equal(at(900).widthAvgDefault, 466, 'the default instance is kept for reference');
  assert.deepEqual(normaliseCoords([{ tag: 'wght', min: 100, default: 400, max: 900 }], { wght: 650 }), [0.5]);
  assert.deepEqual(normaliseCoords([{ tag: 'opsz', min: 12, default: 38, max: 38 }], { opsz: 25 }), [-0.5]);
});
