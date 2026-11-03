import { test } from 'node:test';
import assert from 'node:assert/strict';
import { skeletonOfHtml, extractNavLinks } from './deep/structure.js';

// Hostile pages are the input to the Deep Crawl probe. Each of these is about
// 200 KB and must be handled in well under 200 ms.
const BIG = 200_000;
const pathological = {
  'unterminated script': '<html><script>' + 'x'.repeat(BIG),
  'many open lt': '<a'.repeat(BIG / 2),
  'many lt with a far gt': '<a '.repeat(Math.floor(BIG / 3) - 1) + '>',
  'unclosed comments': '<!--'.repeat(BIG / 4),
  'nested svg': '<svg>'.repeat(BIG / 5),
  'deep nesting': '<div>'.repeat(BIG / 5),
  'script openers': '<script>'.repeat(BIG / 8),
  'endless attributes': '<a href="' + 'a" b="'.repeat(BIG / 6) + '">',
  whitespace: '<a' + ' '.repeat(BIG),
  'nav bombs': '<nav>'.repeat(BIG / 5),
  'href bombs': '<a href'.repeat(BIG / 8) + '>',
  'huge page of links': '<nav>' + '<a href="/p">x</a>'.repeat(BIG / 18) + '</nav>',
};

// Warm up the JIT so a loaded machine running the whole suite in parallel does
// not charge compilation time to the first case.
for (let i = 0; i < 5; i++) {
  skeletonOfHtml(pathological['huge page of links']);
  extractNavLinks(pathological['huge page of links'], 'https://e.com/');
}

for (const [name, html] of Object.entries(pathological)) {
  test(`pathological input stays fast: ${name}`, () => {
    const t0 = performance.now();
    skeletonOfHtml(html);
    extractNavLinks(html, 'https://e.com/');
    const ms = performance.now() - t0;
    assert.ok(ms < 200, `${name} took ${ms.toFixed(0)} ms`);
  });
}

test('input is cut at 200 KB', () => {
  const page = '<div><a href="/early">x</a></div>' + ' '.repeat(250_000) + '<a href="/late">y</a>';
  assert.deepEqual(extractNavLinks(page, 'https://e.com/'), ['https://e.com/early']);
});

test('hrefs are read from quoted, single-quoted and bare attributes', () => {
  const html = '<a class=x href=/a>1</a><a data-href="/no" href=\'/b\'>2</a><a  HREF = "/c">3</a>';
  assert.deepEqual(extractNavLinks(html, 'https://e.com/'), ['https://e.com/a', 'https://e.com/b', 'https://e.com/c']);
});

test('links inside nav/header/footer win over body links', () => {
  const html = '<a href="/body">b</a><header><a href="/h">h</a></header><footer><a href="/f">f</a></footer>';
  assert.deepEqual(extractNavLinks(html, 'https://e.com/'), ['https://e.com/h', 'https://e.com/f']);
});
