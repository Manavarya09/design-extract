// A font request that never answers must not hold an extraction hostage.
// github.com's extraction spent 29.6 s of 57 s in document.fonts.ready.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { chromium } from 'playwright';
import { waitForFonts } from '../src/utils/fonts-ready.js';

test('waitForFonts gives up on a font that never loads', async () => {
  const server = createServer((req, res) => {
    if (req.url.startsWith('/hang')) return; // never answers
    res.writeHead(200, { 'content-type': 'text/html' });
    res.end(`<style>@font-face{font-family:Hang;src:url(/hang.woff2)}body{font-family:Hang,serif}</style><p>text</p>`);
  });
  // Launched first: if there is no browser the test fails, instead of hanging on an open server.
  const browser = await chromium.launch();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  try {
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: 'domcontentloaded' });
    const pending = await page.evaluate(() => document.fonts.status);
    assert.equal(pending, 'loading');
    const t = Date.now();
    await waitForFonts(page, 600);
    const took = Date.now() - t;
    assert.ok(took < 3000, `waited ${took} ms`);
  } finally {
    await browser.close();
    server.closeAllConnections?.();
    server.close();
  }
});
