// Font intelligence: the font file reader, src and URL reading, the guarded fetch
// and identification. The fixture fonts are all SIL Open Font License 1.1 (see
// tests/fixtures/fonts/NOTICE.txt).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { brotliCompressSync, deflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { parseFont, FontParseError } from '../src/font-intel/sfnt.js';
import { parseSrc, describeFontUrl } from '../src/font-intel/source.js';
import { fetchFontBytes, basicHostChecker } from '../src/font-intel/fetch.js';
import { isPublicIp } from '../src/utils/ip-classify.js';
import { identifyFonts } from '../src/font-intel/identify.js';
import { formatFontLines, describeFailure } from '../src/font-intel/format.js';

const dir = join(dirname(fileURLToPath(import.meta.url)), 'fixtures', 'fonts');
const load = (name) => readFileSync(join(dir, name));

// ---- helpers that build container variants of a real font ----------------------

// Table records of a plain sfnt.
function sfntTables(buf) {
  const n = buf.readUInt16BE(4);
  const out = [];
  for (let i = 0; i < n; i++) {
    const rec = 12 + i * 16;
    const offset = buf.readUInt32BE(rec + 8);
    out.push({ tag: buf.toString('latin1', rec, rec + 4), data: buf.subarray(offset, offset + buf.readUInt32BE(rec + 12)) });
  }
  return out;
}

function base128(n) {
  const bytes = [n & 0x7f];
  n >>>= 7;
  while (n > 0) { bytes.unshift((n & 0x7f) | 0x80); n >>>= 7; }
  return Buffer.from(bytes);
}

const WOFF2_KNOWN = { cmap: 0, head: 1, hhea: 2, hmtx: 3, maxp: 4, name: 5, 'OS/2': 6, post: 7, glyf: 10, loca: 11 };

// A WOFF2 file with the same tables. glyf and loca are written as "transformed"
// (filled with filler bytes, as the real transform's output is not needed to read
// names) and hmtx optionally in its transformed form (flags byte + advance widths).
function buildWoff2(sfnt, { transformHmtx = false } = {}) {
  const tables = sfntTables(sfnt).filter((t) => ['cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'glyf', 'loca'].includes(t.tag));
  const hhea = tables.find((t) => t.tag === 'hhea').data;
  const numHMetrics = hhea.readUInt16BE(34);
  const dir = [];
  const streams = [];
  for (const t of tables) {
    let data = t.data;
    let flags = WOFF2_KNOWN[t.tag];
    let transformed = null;
    if (t.tag === 'glyf' || t.tag === 'loca') {
      transformed = Buffer.alloc(Math.max(16, Math.floor(t.data.length / 2)), 0xab);
    } else if (t.tag === 'hmtx' && transformHmtx) {
      const widths = Buffer.alloc(numHMetrics * 2);
      for (let g = 0; g < numHMetrics; g++) widths.writeUInt16BE(t.data.readUInt16BE(g * 4), g * 2);
      transformed = Buffer.concat([Buffer.from([0x03]), widths]);
      flags |= 1 << 6;
    }
    dir.push(Buffer.concat([Buffer.from([flags]), base128(data.length), transformed ? base128(transformed.length) : Buffer.alloc(0)]));
    streams.push(transformed || data);
  }
  const compressed = brotliCompressSync(Buffer.concat(streams));
  const header = Buffer.alloc(48);
  header.write('wOF2', 0, 'latin1');
  header.writeUInt32BE(0x00010000, 4);
  header.writeUInt16BE(tables.length, 12);
  header.writeUInt32BE(compressed.length, 20);
  return Buffer.concat([header, ...dir, compressed]);
}

// A bare TrueType file holding only the given tables.
function buildSfnt(tables) {
  const head = Buffer.alloc(12 + tables.length * 16);
  head.writeUInt32BE(0x00010000, 0);
  head.writeUInt16BE(tables.length, 4);
  let offset = head.length;
  const bodies = [];
  tables.forEach((t, i) => {
    const rec = 12 + i * 16;
    head.write(t.tag, rec, 'latin1');
    head.writeUInt32BE(offset, rec + 8);
    head.writeUInt32BE(t.data.length, rec + 12);
    const padded = Buffer.concat([t.data, Buffer.alloc((4 - (t.data.length % 4)) % 4)]);
    bodies.push(padded);
    offset += padded.length;
  });
  return Buffer.concat([head, ...bodies]);
}

function nameTable(records) {
  const strings = [];
  let at = 0;
  const recs = records.map((r) => {
    const bytes = r.platform === 1 ? Buffer.from(r.bytes) : Buffer.from(r.text, 'utf16le').swap16();
    const rec = Buffer.alloc(12);
    rec.writeUInt16BE(r.platform, 0); rec.writeUInt16BE(r.encoding, 2); rec.writeUInt16BE(r.language, 4);
    rec.writeUInt16BE(r.id, 6); rec.writeUInt16BE(bytes.length, 8); rec.writeUInt16BE(at, 10);
    strings.push(bytes);
    at += bytes.length;
    return rec;
  });
  const header = Buffer.alloc(6);
  header.writeUInt16BE(records.length, 2);
  header.writeUInt16BE(6 + records.length * 12, 4);
  return Buffer.concat([header, ...recs, ...strings]);
}

// ---- name table, on real OFL fonts ---------------------------------------------

test('TTF: family, style, version, foundry, designer and licence come from the name table', () => {
  const f = parseFont(load('InterTight-Regular.subset.ttf'));
  assert.equal(f.format, 'ttf');
  assert.equal(f.names.family, 'Inter Tight');
  assert.equal(f.names.subfamily, 'Regular');
  assert.equal(f.names.fullName, 'Inter Tight');
  assert.equal(f.names.postscript, 'InterTight-Regular');
  assert.equal(f.names.version, 'Version 3.004');
  assert.equal(f.names.manufacturer, 'rsms');
  assert.equal(f.names.designer, 'Rasmus Andersson');
  assert.equal(f.names.copyright, 'Copyright 2022 The Inter Project Authors (https://github.com/rsms/inter-tight)');
  assert.match(f.names.licence, /SIL Open Font License, Version 1\.1/);
  assert.equal(f.names.licenceUrl, 'https://scripts.sil.org/OFL');
  assert.equal(f.metrics.vendorId, 'RSMS');
  assert.equal(f.variable, false);
});

test('TTF: metrics for comparing fonts', () => {
  const m = parseFont(load('InterTight-Regular.subset.ttf')).metrics;
  assert.equal(m.unitsPerEm, 2048);
  assert.equal(m.xHeight, 1118);
  assert.equal(m.capHeight, 1490);
  assert.equal(m.ascender, 1984);
  assert.equal(m.descender, -494);
  assert.equal(m.lineGap, 0);
  assert.equal(m.weightClass, 400);
  assert.equal(m.widthClass, 5);
  assert.equal(m.fsType, 0);
  assert.equal(m.fixedPitch, false);
  // Weighted average advance, about 0.43 em for this tight sans.
  assert.ok(m.widthAvg > 840 && m.widthAvg < 900, `widthAvg ${m.widthAvg}`);
});

test('WOFF gives the same names and metrics as the TTF it was made from', () => {
  const ttf = parseFont(load('InterTight-Regular.subset.ttf'));
  const woff = parseFont(load('InterTight-Regular.subset.woff'));
  assert.equal(woff.format, 'woff');
  assert.deepEqual(woff.names, ttf.names);
  assert.deepEqual(woff.metrics, ttf.metrics);
});

test('WOFF2 from Google Fonts: variable axes and a stripped licence', () => {
  const f = parseFont(load('Geist-latin-variable.woff2'));
  assert.equal(f.format, 'woff2');
  assert.equal(f.names.family, 'Geist');
  assert.equal(f.names.version, 'Version 1.401');
  assert.equal(f.names.copyright, 'Copyright 2024 The Geist Project Authors (https://github.com/vercel/geist-font.git)');
  assert.equal(f.names.licenceUrl, 'https://openfontlicense.org');
  assert.equal(f.names.licence, undefined);
  assert.equal(f.variable, true);
  assert.deepEqual(f.axes, [{ tag: 'wght', min: 100, default: 400, max: 900 }]);
  assert.equal(f.metrics.xHeight, 530);
  assert.equal(f.metrics.capHeight, 710);
  assert.equal(f.metrics.vendorId, 'VRCL');
});

test('WOFF2 monospace font reports fixed pitch and a 0.6 em advance', () => {
  const f = parseFont(load('GeistMono-latin-variable.woff2'));
  assert.equal(f.names.family, 'Geist Mono');
  assert.equal(f.metrics.fixedPitch, true);
  assert.equal(f.metrics.widthAvg, 600);
});

test('Geist TTF carries the full licence text, manufacturer and designer', () => {
  const f = parseFont(load('Geist-Regular.subset.ttf'));
  assert.equal(f.names.family, 'Geist');
  assert.match(f.names.licence, /SIL Open Font License, Version 1\.1/);
  assert.match(f.names.manufacturer, /Vercel/);
  assert.match(f.names.designer, /Basement\.studio/);
  assert.equal(f.metrics.widthAvg > 440 && f.metrics.widthAvg < 480, true);
});

test('the average width of the variable WOFF2 matches the static TTF within 1%', () => {
  const a = parseFont(load('Geist-latin-variable.woff2')).metrics.widthAvg;
  const b = parseFont(load('Geist-Regular.subset.ttf')).metrics.widthAvg;
  assert.ok(Math.abs(a - b) / b < 0.01, `${a} vs ${b}`);
});

test('a WOFF2 with transformed glyf, loca and hmtx still reads names and widths', () => {
  const ttf = load('InterTight-Regular.subset.ttf');
  const plain = parseFont(ttf);
  for (const transformHmtx of [false, true]) {
    const f = parseFont(buildWoff2(ttf, { transformHmtx }));
    assert.equal(f.format, 'woff2');
    assert.deepEqual(f.names, plain.names);
    assert.equal(f.metrics.xHeight, plain.metrics.xHeight);
    assert.equal(f.metrics.widthAvg, plain.metrics.widthAvg, `transformHmtx=${transformHmtx}`);
  }
});

test('name decoding: Windows names are UTF-16, Mac names are Mac Roman, Windows English wins', () => {
  const name = nameTable([
    { platform: 1, encoding: 0, language: 0, id: 1, bytes: [0x43, 0x61, 0x66, 0x8e] }, // "Café" in Mac Roman
    { platform: 1, encoding: 0, language: 0, id: 9, bytes: [0x4a, 0x6f, 0x73, 0x8e] },
    { platform: 3, encoding: 1, language: 0x409, id: 1, text: 'Café Win' },
    { platform: 3, encoding: 1, language: 0x407, id: 2, text: 'Normal' },
  ]);
  const f = parseFont(buildSfnt([{ tag: 'name', data: name }]));
  assert.equal(f.names.family, 'Café Win');
  assert.equal(f.names.designer, 'José');
  assert.equal(f.names.subfamily, 'Normal');
});

test('not a font, truncated and oversized inputs are refused with FontParseError', () => {
  assert.throws(() => parseFont(Buffer.from('<html>not a font at all</html>')), FontParseError);
  assert.throws(() => parseFont(Buffer.alloc(4)), FontParseError);
  assert.throws(() => parseFont(load('Geist-latin-variable.woff2').subarray(0, 2000)), FontParseError);
  assert.throws(() => parseFont(load('InterTight-Regular.subset.ttf').subarray(0, 400)), FontParseError);
  // A WOFF table that claims 4 GB once unpacked is refused before anything is inflated.
  const woff = (comp, orig, data) => {
    const head = Buffer.alloc(64);
    head.write('wOFF', 0, 'latin1'); head.writeUInt32BE(0x00010000, 4); head.writeUInt16BE(1, 12);
    head.write('name', 44, 'latin1'); head.writeUInt32BE(64, 48); head.writeUInt32BE(comp, 52); head.writeUInt32BE(orig, 56);
    return Buffer.concat([head, data]);
  };
  assert.throws(() => parseFont(woff(10, 0xffffff00, Buffer.alloc(10))), /size cap/);
  // A WOFF table whose zlib data is garbage.
  assert.throws(() => parseFont(woff(10, 40, Buffer.alloc(10, 7))), FontParseError);
});

// ---- src and URLs -------------------------------------------------------------

test('parseSrc reads url(), format() and local() in any quoting', () => {
  const src = 'local("Inter Var"), url(/f/a.woff2) format("woff2"), url(\'https://cdn.x.com/b.woff\') format(woff), url(data:font/woff2;base64,AAA)';
  assert.deepEqual(parseSrc(src, 'https://site.com/page'), [
    { kind: 'local', name: 'Inter Var' },
    { kind: 'url', url: 'https://site.com/f/a.woff2', format: 'woff2' },
    { kind: 'url', url: 'https://cdn.x.com/b.woff', format: 'woff' },
    { kind: 'data' },
  ]);
});

test('describeFontUrl: Google Fonts, Adobe Fonts and self-hosted files', () => {
  const g = describeFontUrl('https://fonts.gstatic.com/s/interTight/v7/NGSwv5HMAFg6IuGlBNMjxJEL2VmU3NS7Z2mjDw-qXCRToK8EPg.woff2');
  assert.equal(g.provider.id, 'google-fonts');
  assert.equal(g.kind, 'open');
  assert.equal(g.familyHint, 'InterTight');
  assert.equal(g.format, 'woff2');

  const a = describeFontUrl('https://use.typekit.net/af/abc123/00000000000000007735a1a1/30/l?primer=x&fvd=n4', 'woff2');
  assert.equal(a.provider.id, 'adobe-fonts');
  assert.equal(a.kind, 'adobe');

  const own = describeFontUrl('https://example.com/assets/fonts/Brand-SemiBold.woff2');
  assert.equal(own.provider, null);
  assert.equal(own.kind, 'self-hosted');
  assert.equal(own.weightHint, 600);
  assert.equal(describeFontUrl('https://example.com/f/Brand-Italic-400.ttf').styleHint, 'italic');
  assert.equal(describeFontUrl('https://cloud.typography.com/123/456/font.woff2').kind, 'commercial');
});

// ---- fetch ---------------------------------------------------------------------

function serve(handler) {
  return new Promise((resolve) => {
    const server = http.createServer(handler);
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

// A checker that allows the test server and blocks everything else.
const allowLocal = { check: async (h) => (h === '127.0.0.1' ? { ok: true, addresses: ['127.0.0.1'] } : { ok: false, reason: 'blocked' }) };

test('fetch: reads a font through the checker, follows a checked redirect, enforces the size cap', async () => {
  const font = load('InterTight-Regular.subset.ttf');
  const { server, port } = await serve((req, res) => {
    if (req.url === '/font.ttf') { res.writeHead(200, { 'content-length': font.length }); res.end(font); }
    else if (req.url === '/redirect') { res.writeHead(302, { location: '/font.ttf' }); res.end(); }
    else if (req.url === '/away') { res.writeHead(302, { location: 'http://169.254.169.254/latest/meta-data' }); res.end(); }
    else if (req.url === '/loop') { res.writeHead(302, { location: '/loop' }); res.end(); }
    else if (req.url === '/chunked') { res.writeHead(200); res.write(Buffer.alloc(4000)); setTimeout(() => res.end(Buffer.alloc(4000)), 20); }
    else { res.writeHead(404); res.end(); }
  });
  const opts = { checker: allowLocal, extraPorts: [port] };
  try {
    const base = `http://127.0.0.1:${port}`;
    const ok = await fetchFontBytes(`${base}/font.ttf`, opts);
    assert.equal(ok.ok, true);
    assert.equal(ok.bytes.length, font.length);
    assert.equal(parseFont(ok.bytes).names.family, 'Inter Tight');

    assert.equal((await fetchFontBytes(`${base}/redirect`, opts)).ok, true);
    assert.deepEqual(await fetchFontBytes(`${base}/away`, opts), { ok: false, reason: 'blocked' });
    assert.deepEqual(await fetchFontBytes(`${base}/loop`, opts), { ok: false, reason: 'too_many_redirects' });
    assert.deepEqual(await fetchFontBytes(`${base}/font.ttf`, { ...opts, maxBytes: 1000 }), { ok: false, reason: 'too_large' });
    assert.deepEqual(await fetchFontBytes(`${base}/chunked`, { ...opts, maxBytes: 5000 }), { ok: false, reason: 'too_large' });
    assert.deepEqual(await fetchFontBytes(`${base}/missing`, opts), { ok: false, reason: 'http_404' });
    // The port is not allowed unless the test opts in.
    assert.deepEqual(await fetchFontBytes(`${base}/font.ttf`, { checker: allowLocal }), { ok: false, reason: 'blocked' });
  } finally {
    server.close();
  }
});

test('fetch: private addresses, odd schemes and unresolvable names are refused by the default checker', async () => {
  const checker = basicHostChecker();
  for (const url of ['http://127.0.0.1/a.woff2', 'http://localhost/a.woff2', 'http://169.254.169.254/a', 'http://10.0.0.5/a', 'http://[::1]/a', 'http://[fd00::1]/a', 'http://[::ffff:192.168.1.1]/a']) {
    assert.deepEqual(await fetchFontBytes(url, { checker }), { ok: false, reason: 'blocked' }, url);
  }
  assert.deepEqual(await fetchFontBytes('file:///etc/passwd', { checker }), { ok: false, reason: 'bad_url' });
  assert.deepEqual(await fetchFontBytes('ftp://example.com/a', { checker }), { ok: false, reason: 'bad_url' });
  assert.deepEqual(await fetchFontBytes('https://example.com:8443/a', { checker }), { ok: false, reason: 'blocked' });
});

test('fetch: IPv6 forms that embed a private IPv4 address are refused', async () => {
  const checker = basicHostChecker();
  const v4s = { loopback: [127, 0, 0, 1], rfc1918: [10, 0, 0, 1], metadata: [169, 254, 169, 254] };
  const hex = (a, b) => ((a << 8) | b).toString(16);
  const forms = [];
  for (const [name, [a, b, c, d]] of Object.entries(v4s)) {
    const hi = hex(a, b);
    const lo = hex(c, d);
    forms.push(
      [`nat64 ${name}`, `64:ff9b::${hi}:${lo}`],
      [`nat64 dotted ${name}`, `64:ff9b::${a}.${b}.${c}.${d}`],
      [`6to4 ${name}`, `2002:${hi}:${lo}::`],
      [`6to4 ${name} with host bits`, `2002:${hi}:${lo}:1::1`],
      [`compat ${name}`, `::${hi}:${lo}`],
      [`compat dotted ${name}`, `::${a}.${b}.${c}.${d}`],
      [`mapped ${name}`, `::ffff:${hi}:${lo}`],
      [`mapped dotted ${name}`, `::ffff:${a}.${b}.${c}.${d}`],
      [`site-local ${name}`, `fec0::${hi}:${lo}`],
    );
  }
  forms.push(['site-local', 'fec0::1'], ['unique-local', 'fd00::1'], ['link-local', 'fe80::1'], ['loopback', '::1'], ['unspecified', '::']);
  for (const [label, ip] of forms) {
    assert.equal(isPublicIp(ip), false, `${label}: ${ip}`);
    assert.deepEqual(await fetchFontBytes(`http://[${ip}]/a.woff2`, { checker }), { ok: false, reason: 'blocked' }, `${label}: ${ip}`);
  }
  // The same forms around a public address stay public, so the rule is not just "refuse IPv6".
  assert.equal(isPublicIp('64:ff9b::808:808'), true);
  assert.equal(isPublicIp('2002:808:808::'), true);
  assert.equal(isPublicIp('2606:4700:4700::1111'), true);
});

test('fetch: a host that resolves to a mix of public and embedded-private IPv6 answers is refused', async () => {
  const dns = await import('node:dns');
  const original = dns.promises.lookup;
  dns.promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }, { address: '64:ff9b::7f00:1', family: 6 }];
  try {
    assert.deepEqual(await fetchFontBytes('https://fonts.example.test/a.woff2', { checker: basicHostChecker() }), { ok: false, reason: 'blocked' });
  } finally {
    dns.promises.lookup = original;
  }
});

test('fetch: a server that drips bytes is cut off at the total deadline', async () => {
  const { server, port } = await serve((req, res) => {
    if (req.url === '/hop') { setTimeout(() => { res.writeHead(302, { location: '/hop' }); res.end(); }, 150); return; }
    res.writeHead(200);
    const t = setInterval(() => res.write('x'), 40);
    res.on('close', () => clearInterval(t));
  });
  const base = `http://127.0.0.1:${port}`;
  try {
    // Bytes keep arriving, so the idle timeout (5 s) never fires; only the deadline can end this.
    let t0 = Date.now();
    assert.deepEqual(await fetchFontBytes(`${base}/drip`, { checker: allowLocal, extraPorts: [port], timeoutMs: 5000, deadlineMs: 300 }), { ok: false, reason: 'timeout' });
    assert.ok(Date.now() - t0 < 1500, `took ${Date.now() - t0} ms`);

    // Redirect hops share one deadline: each hop is quick, the chain is not.
    t0 = Date.now();
    assert.deepEqual(await fetchFontBytes(`${base}/hop`, { checker: allowLocal, extraPorts: [port], deadlineMs: 400 }), { ok: false, reason: 'timeout' });
    assert.ok(Date.now() - t0 < 1500, `took ${Date.now() - t0} ms`);

    // A checker that never answers is bound by it too.
    t0 = Date.now();
    const hang = { check: () => new Promise(() => {}) };
    assert.deepEqual(await fetchFontBytes(`${base}/x`, { checker: hang, extraPorts: [port], deadlineMs: 200 }), { ok: false, reason: 'timeout' });
    assert.ok(Date.now() - t0 < 1500);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});

test('fetch: connects to the address the checker validated, not the name', async () => {
  const { server, port } = await serve((req, res) => { res.writeHead(200); res.end(load('InterTight-Regular.subset.ttf')); });
  // The name would resolve elsewhere; only the checker's address matters.
  const checker = { check: async () => ({ ok: true, addresses: ['127.0.0.1'] }) };
  try {
    const r = await fetchFontBytes(`http://fonts.example.test:${port}/a.ttf`, { checker, extraPorts: [port] });
    assert.equal(r.ok, true);
  } finally {
    server.close();
  }
});

// ---- identification ------------------------------------------------------------

test('identifyFonts: provider from the URL, name table from the file, nothing fetched twice', async () => {
  const files = {
    'https://fonts.gstatic.com/s/geist/v1/a.woff2': load('Geist-latin-variable.woff2'),
    'https://example.com/fonts/Brand-Regular.ttf': load('InterTight-Regular.subset.ttf'),
    'https://example.com/fonts/Mystery.woff2': load('GeistMono-latin-variable.woff2'),
  };
  const asked = [];
  const fetchBytes = async (url) => { asked.push(url); return files[url] ? { ok: true, bytes: files[url] } : { ok: false, reason: 'http_404' }; };
  const block = {
    fonts: [
      { family: 'Geist', source: 'google-fonts', weights: ['400'], styles: ['normal'], urls: ['url(https://fonts.gstatic.com/s/geist/v1/a.woff2) format("woff2")'] },
      { family: 'Brand Sans', source: 'self-hosted', weights: ['400'], styles: ['normal'], urls: ['url(/fonts/Brand-Regular.ttf) format("truetype"), url(/fonts/Brand-Regular.ttf)'] },
      { family: 'Lost', source: 'self-hosted', weights: ['400'], styles: ['normal'], urls: ['url(/fonts/missing.woff2) format("woff2")'] },
    ],
    // Loaded by the page but in a stylesheet that could not be read.
    loadedFiles: ['https://example.com/fonts/Mystery.woff2', 'https://fonts.gstatic.com/s/geist/v1/a.woff2'],
  };
  const r = await identifyFonts(block, { baseUrl: 'https://example.com/', fetchBytes });

  assert.equal(asked.filter((u) => u.endsWith('/a.woff2')).length, 1, 'a claimed URL is not fetched again');
  const geist = r.fonts.find((f) => f.family === 'Geist');
  assert.equal(geist.provider.id, 'google-fonts');
  assert.equal(geist.kind, 'open');
  assert.equal(geist.nameTable.family, 'Geist');
  assert.equal(geist.nameTable.version, 'Version 1.401');
  assert.equal(geist.nameTable.foundry, 'Vercel');
  assert.equal(geist.variable, true);
  assert.equal(geist.names, undefined, 'basic detail leaves out licence text and metrics');
  assert.equal(geist.metrics, undefined);

  const brand = r.fonts.find((f) => f.family === 'Brand Sans');
  assert.equal(brand.provider, null);
  assert.equal(brand.kind, 'self-hosted');
  assert.equal(brand.nameTable.family, 'Inter Tight');
  assert.equal(brand.nameTable.foundry, 'rsms');
  assert.equal(brand.files.length, 1);

  const lost = r.fonts.find((f) => f.family === 'Lost');
  assert.equal(lost.files[0].analysed, false);
  assert.equal(lost.files[0].reason, 'http_404');

  const detected = r.fonts.find((f) => f.family === 'Geist Mono');
  assert.equal(detected.source, 'detected');
  assert.equal(detected.kind, 'self-hosted');
});

test('identifyFonts: full detail adds every name field and the metrics', async () => {
  const bytes = load('Geist-Regular.subset.ttf');
  const r = await identifyFonts(
    { fonts: [{ family: 'Geist', source: 'self-hosted', urls: ['url(https://example.com/g.ttf)'] }] },
    { detail: 'full', fetchBytes: async () => ({ ok: true, bytes }) },
  );
  const f = r.fonts[0];
  assert.match(f.names.licence, /Open Font License/);
  assert.equal(f.metrics.xHeight, 530);
});

test('identifyFonts: caps the number of families and files it reads', async () => {
  const bytes = load('InterTight-Regular.subset.ttf');
  let calls = 0;
  const fonts = Array.from({ length: 30 }, (_, i) => ({
    family: `Fam ${i}`, source: 'self-hosted',
    urls: [`url(https://example.com/${i}-a.woff2)`, `url(https://example.com/${i}-b.woff2)`, `url(https://example.com/${i}-c.woff2)`],
  }));
  const r = await identifyFonts({ fonts }, { fetchBytes: async () => { calls++; return { ok: true, bytes }; } });
  assert.ok(r.fonts.length <= 10);
  assert.ok(calls <= 16, `fetched ${calls} files`);
});

test('a font from a Google Fonts link with no readable @font-face is still attributed to Google', async () => {
  const r = await identifyFonts({ fonts: [{ family: 'Inter', source: 'google-fonts', weights: ['400'], styles: ['normal'], urls: [] }] }, { fetchBytes: async () => assert.fail('nothing to fetch') });
  assert.equal(r.fonts[0].provider.id, 'google-fonts');
  assert.equal(r.fonts[0].kind, 'open');
});

test('CLI text: provider, file name, version, foundry, and why a file could not be read', async () => {
  const files = { 'https://example.com/a.ttf': load('InterTight-Regular.subset.ttf') };
  const r = await identifyFonts({
    fonts: [
      { family: 'Brand', source: 'self-hosted', urls: ['url(https://example.com/a.ttf)'] },
      { family: 'Gone', source: 'self-hosted', urls: ['url(https://example.com/gone.woff2)'] },
      { family: 'Plain', source: 'system', urls: [] },
    ],
  }, { fetchBytes: async (u) => (files[u] ? { ok: true, bytes: files[u] } : { ok: false, reason: 'http_404' }) });
  assert.deepEqual(formatFontLines(r.fonts[0]), ['Brand  (self-hosted)', '  file name: Inter Tight Regular / v3.004 / foundry: rsms / designer: Rasmus Andersson', '  files: 1 (ttf)']);
  assert.equal(formatFontLines(r.fonts[1])[1], '  server answered 404');
  assert.equal(formatFontLines(r.fonts[2])[1], '  no font file URL found');
  assert.equal(describeFailure('too_large'), 'file over the size cap');
});
