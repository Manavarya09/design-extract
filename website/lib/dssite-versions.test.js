import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isNewContent, resolveVersion, versionAsOf, visibleVersions } from './dssite/versions.js';
import { docHash } from './dssite/doc.js';
import { docOf } from './dssite/test-fixture.js';

const V = [
  { n: 1, created_at: '2026-01-01T00:00:00Z' },
  { n: 2, created_at: '2026-02-01T00:00:00Z' },
  { n: 3, created_at: '2026-03-01T00:00:00Z' },
  { n: 4, created_at: '2026-04-01T00:00:00Z' },
];

test('unpinned: the newest version is current', () => {
  const r = resolveVersion(V);
  assert.equal(r.current.n, 4);
  assert.equal(r.version.n, 4);
  assert.equal(r.picked, false);
  assert.deepEqual(r.visible.map((v) => v.n), [4, 3, 2, 1]);
});

test('pinned: visitors see the pin as current and never anything newer', () => {
  const r = resolveVersion(V, { pinned: 2 });
  assert.equal(r.current.n, 2);
  assert.equal(r.version.n, 2);
  assert.deepEqual(r.visible.map((v) => v.n), [2, 1]);
  // asking for a newer one falls back to the pin
  const peek = resolveVersion(V, { pinned: 2, n: 4 });
  assert.equal(peek.version.n, 2);
  assert.equal(peek.picked, false);
});

test('view as of: pick an older version by number', () => {
  const r = resolveVersion(V, { n: '2' });
  assert.equal(r.version.n, 2);
  assert.equal(r.picked, true);
  assert.equal(r.current.n, 4);
});

test('view as of: asking for the current one is not "picked"', () => {
  assert.equal(resolveVersion(V, { n: 4 }).picked, false);
});

test('view as of: unknown, junk or hidden requests fall back to current', () => {
  for (const n of [99, 0, -1, 'abc', 1.5, '']) {
    const r = resolveVersion(V, { n });
    assert.equal(r.version.n, 4, String(n));
    assert.equal(r.picked, false);
  }
});

test('view as of a date: the newest version at or before it', () => {
  const visible = visibleVersions(V, null);
  assert.equal(versionAsOf(visible, '2026-02-15T00:00:00Z').n, 2);
  assert.equal(versionAsOf(visible, '2026-03-01T00:00:00Z').n, 3);
  assert.equal(versionAsOf(visible, '2025-12-31T00:00:00Z'), null);
  assert.equal(versionAsOf(visible, 'not a date'), null);
  const r = resolveVersion(V, { asOf: '2026-02-15T00:00:00Z' });
  assert.equal(r.version.n, 2);
  assert.equal(r.picked, true);
  // a date past the pin still stops at the pin
  assert.equal(resolveVersion(V, { pinned: 2, asOf: '2026-12-31T00:00:00Z' }).version.n, 2);
});

test('no versions at all gives nothing, not a crash', () => {
  const r = resolveVersion([]);
  assert.equal(r.version, null);
  assert.equal(r.current, null);
  assert.deepEqual(resolveVersion(undefined).visible, []);
});

test('a new version is made only when the content changed', () => {
  const a = docHash(docOf('#8a4fe0'));
  const same = docHash(docOf('#8a4fe0'));
  const other = docHash(docOf('#d4f56b'));
  assert.equal(a, same);
  assert.equal(isNewContent(a, same), false);
  assert.equal(isNewContent(a, other), true);
  assert.equal(isNewContent(null, a), true);
});
