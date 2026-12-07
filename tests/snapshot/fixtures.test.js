// The headline test: two real captures of the same site, taken minutes apart,
// must produce zero reported changes. Different sites must produce plenty.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { diffSnapshots, summarizeDiff } from '../../src/snapshot/index.js';
import { fixture } from './helpers.js';

const SITES = ['stripe', 'gov', 'linear', 'vercel', 'github'];

for (const site of SITES) {
  test(`${site}: two captures of the same site report no changes`, () => {
    const a = fixture(`${site}-a.snapshot.json`);
    const b = fixture(`${site}-b.snapshot.json`);
    const d = diffSnapshots(a, b);
    assert.deepEqual(d.changes, [], JSON.stringify(d.changes));
    assert.equal(d.severity, 'none');
    assert.equal(d.score, 0);
    assert.equal(diffSnapshots(b, a).changes.length, 0);
  });

  test(`${site}: a snapshot is 5-20 KB`, () => {
    const size = JSON.stringify(fixture(`${site}-a.snapshot.json`)).length;
    assert.ok(size > 5000 && size < 20 * 1024, `${size} bytes`);
  });
}

test('stripe capture noise is absorbed by the incidental-component rule', () => {
  const d = diffSnapshots(fixture('stripe-a.snapshot.json'), fixture('stripe-b.snapshot.json'));
  assert.deepEqual(d.suppressed.map(s => s.reason), ['incidental-component', 'incidental-component']);
});

test('different sites differ a lot, with major role changes', () => {
  const s = fixture('stripe-a.snapshot.json'), g = fixture('gov-a.snapshot.json'), l = fixture('linear-a.snapshot.json');
  for (const other of [g, l]) {
    const d = diffSnapshots(s, other);
    assert.equal(d.severity, 'major');
    assert.ok(d.score > 40, `score ${d.score}`);
    assert.ok(d.changes.some(c => c.key === 'colors.role.primary'));
    assert.ok(d.changes.some(c => c.key === 'font.body'));
    assert.ok(summarizeDiff(d).length > 5);
  }
});

test('a small hand edit of a real snapshot is reported precisely', () => {
  const a = fixture('stripe-a.snapshot.json');
  const b = JSON.parse(JSON.stringify(a));
  b.componentStyles.buttons.radius = 12;
  b.roles.primary = '#4f46e5';
  const d = diffSnapshots(a, b);
  assert.deepEqual(d.changes.map(c => c.key).sort(), ['colors.role.primary', 'components.buttons.radius']);
  assert.equal(d.severity, 'major');
  assert.ok(d.score < 10, `score ${d.score}`);
  assert.deepEqual(summarizeDiff(d), [
    summarizeDiff(d)[0],
    'button radius 4px → 12px',
  ]);
  assert.match(summarizeDiff(d)[0], /^primary colour changed/);
});
