// #215: text that sits on an ancestor's background has to reach the WCAG score.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { crawlPage } from '../src/crawler.js';
import { extractAccessibility } from '../src/extractors/accessibility.js';

async function score(html) {
  const server = createServer((req, res) => {
    res.writeHead(200, { 'content-type': 'text/html' });
    res.end(html);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  try {
    const data = await crawlPage(`http://127.0.0.1:${server.address().port}/`, { states: false, consent: false });
    return extractAccessibility(data.light.computedStyles);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
}

const colours = (a11y) => a11y.pairs.map((p) => `${p.foreground} on ${p.background}`).sort();

test('text is scored against the background an ancestor paints', async () => {
  const a11y = await score(`<body style="background:#030712">
    <div style="display:contents;background:#ffffff"><p style="color:#42454d">dim on the page background</p></div>
    <section style="background:#ffffff"><div><p style="color:#000000">black on a white card</p></div></section>`);
  assert.deepEqual(colours(a11y), ['#000000 on #ffffff', '#42454d on #030712']);
  assert.equal(a11y.failCount, 1);
});

test('text on an unpainted page is scored against the white canvas', async () => {
  const a11y = await score('<p style="color:#aaaaaa">light grey</p>');
  assert.deepEqual(colours(a11y), ['#aaaaaa on #ffffff']);
});

test('text whose background cannot be read from the DOM is left out', async () => {
  const a11y = await score(`<body style="background:#ffffff">
    <div style="background-image:linear-gradient(#000,#111)"><p style="color:#eeeeee">over a gradient</p></div>
    <div style="background:rgba(0,0,0,0.5)"><p style="color:#dddddd">over a translucent layer</p></div>
    <div style="position:absolute;top:200px"><p style="color:#cccccc">positioned, maybe over a sibling</p></div>
    <div style="position:relative"><div style="position:absolute;inset:0;background:#000000"></div><p style="position:relative;color:#eeeeff">over a sibling layer</p></div>
    <div style="opacity:0"><p style="color:#bbbbbb">faded out</p></div>
    <p style="color:#aaaaaa;display:none">not rendered</p>
    <p style="color:#999999;visibility:hidden">hidden</p>
    <span style="color:#888888;position:absolute;width:1px;height:1px;overflow:hidden">screen reader only</span>`);
  assert.deepEqual(colours(a11y), []);
});

test('a dark colour scheme with no painted background is not assumed white', async () => {
  const a11y = await score('<style>:root{color-scheme:dark}</style><p>default text</p>');
  assert.deepEqual(colours(a11y), []);
});
