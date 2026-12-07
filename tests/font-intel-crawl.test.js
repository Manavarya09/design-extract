// The crawler records the font files a page really requests, so font intelligence
// still finds them when a stylesheet's @font-face rules cannot be read.

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { crawlPage } from '../src/crawler.js';
import { extractFonts } from '../src/extractors/fonts.js';

const font = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'fixtures', 'fonts', 'Geist-latin-variable.woff2'));

describe('crawlPage: font files', () => {
  let page; let sheets; let url; let otherOrigin;

  before(async () => {
    // A second origin serves a stylesheet without CORS headers, so the page cannot read its rules.
    sheets = createServer((req, res) => {
      if (req.url === '/cross.css') {
        res.writeHead(200, { 'content-type': 'text/css' });
        res.end('@font-face{font-family:"Cross Face";src:url(/cross.woff2) format("woff2");font-weight:400}');
      } else if (req.url === '/cross.woff2') {
        res.writeHead(200, { 'content-type': 'font/woff2', 'access-control-allow-origin': '*' });
        res.end(font);
      } else { res.writeHead(404); res.end(); }
    });
    await new Promise((r) => sheets.listen(0, '127.0.0.1', r));
    otherOrigin = `http://127.0.0.1:${sheets.address().port}`;

    page = createServer((req, res) => {
      if (req.url === '/own.woff2') { res.writeHead(200, { 'content-type': 'font/woff2' }); res.end(font); return; }
      res.writeHead(200, { 'content-type': 'text/html' });
      res.end(`<!doctype html><html><head><title>fonts</title>
<style>@font-face{font-family:"Own Face";src:url(/own.woff2) format("woff2");font-weight:400}
body{font-family:"Own Face",serif}h1{font-family:"Cross Face",serif}</style>
<link rel="stylesheet" href="${otherOrigin}/cross.css"></head>
<body><h1>Heading</h1><p>Body text that uses the font.</p></body></html>`);
    });
    await new Promise((r) => page.listen(0, '127.0.0.1', r));
    url = `http://127.0.0.1:${page.address().port}/`;
  });

  after(async () => {
    await new Promise((r) => page.close(r));
    await new Promise((r) => sheets.close(r));
  });

  it('lists every font file the page requested, readable stylesheet or not', { timeout: 60000 }, async () => {
    const data = await crawlPage(url);
    const loaded = data.light.fontData.loadedFiles;
    assert.ok(loaded.includes(`${url}own.woff2`), loaded.join());
    assert.ok(loaded.includes(`${otherOrigin}/cross.woff2`), loaded.join());
    const own = data.light.fontData.fontFaces.find((f) => f.family === 'Own Face');
    assert.match(own.src, /own\.woff2/, 'the readable @font-face still gives its src');
    assert.ok(own.src.includes(`${url}own.woff2`), `a relative src is made absolute: ${own.src}`);
    // The cross-origin sheet has no CORS headers, but the browser loaded it: its
    // rules are read from that response, and its relative src resolves against the
    // stylesheet's origin, not the page's (stripe.com, vercel.com, notion.so).
    const cross = data.light.fontData.fontFaces.find((f) => f.family === 'Cross Face');
    assert.ok(cross, data.light.fontData.fontFaces.map((f) => f.family).join());
    assert.ok(cross.src.includes(`${otherOrigin}/cross.woff2`), cross.src);
  });

  it('extractFonts passes the loaded files on', () => {
    const out = extractFonts({ fontFaces: [], googleFontsLinks: [], documentFonts: [], loadedFiles: ['https://x.test/a.woff2'] });
    assert.deepEqual(out.loadedFiles, ['https://x.test/a.woff2']);
    assert.deepEqual(extractFonts({}).loadedFiles, []);
  });
});
