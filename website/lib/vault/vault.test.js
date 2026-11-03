import test from 'node:test';
import assert from 'node:assert/strict';
import { contentHash, stableStringify } from './core.js';
import { toSnapshot, diffSnapshots, changeKeys } from '../../../src/snapshot/index.js';
import { groupChanges, categoryOf, labelFor, spacingRows, paletteOf, verdict, inkOn, show } from './view.js';
import { toBuffer } from './files.js';

const design = (primary, extra = {}) => ({
  colors: { primary: { hex: primary }, all: [{ hex: primary, areaShare: 0.2, count: 40 }, { hex: '#ffffff', areaShare: 0.6, count: 90 }], backgrounds: ['#ffffff'], text: ['#111111'] },
  typography: { families: [{ name: 'Inter', usage: 'all', count: 50 }] },
  spacing: { base: 4, scale: [4, 8, 16] },
  ...extra,
});

test('stableStringify ignores key order', () => {
  assert.equal(stableStringify({ b: 1, a: [2, { d: 1, c: 2 }] }), stableStringify({ a: [2, { c: 2, d: 1 }], b: 1 }));
});

test('contentHash ignores capturedAt but sees real changes', () => {
  const a = toSnapshot(design('#8a4fe0'), { url: 'https://x.com' });
  const b = { ...a, capturedAt: '2030-01-01T00:00:00.000Z' };
  assert.equal(contentHash(a), contentHash(b));
  assert.notEqual(contentHash(a), contentHash(toSnapshot(design('#1c1f3b'), { url: 'https://x.com' })));
});

test('the same site twice diffs to nothing', () => {
  const a = toSnapshot(design('#8a4fe0'), { url: 'https://x.com' });
  const diff = diffSnapshots(a, toSnapshot(design('#8a4fe0'), { url: 'https://x.com' }));
  assert.equal(diff.changes.length, 0);
  assert.equal(diff.severity, 'none');
});

test('a primary colour change is major and grouped under colour', () => {
  const diff = diffSnapshots(
    toSnapshot(design('#8a4fe0'), { url: 'https://x.com' }),
    toSnapshot(design('#d4f56b'), { url: 'https://x.com' }),
  );
  assert.equal(diff.severity, 'major');
  assert.ok(changeKeys(diff).includes('colors.role.primary'));
  const groups = groupChanges(diff.changes);
  assert.equal(groups[0].id, 'colors');
  assert.equal(groups[0].worst, 'major');
  assert.match(verdict(diff), /major/);
});

test('categoryOf folds engine names into the six groups', () => {
  assert.equal(categoryOf({ category: 'colour' }), 'colors');
  assert.equal(categoryOf({ category: 'fonts' }), 'type');
  assert.equal(categoryOf({ category: 'radii' }), 'shape');
  assert.equal(categoryOf({ category: 'weird' }), 'other');
  assert.equal(labelFor({ key: 'colors.role.fontBody' }), 'Font body colour');
});

test('labelFor names weights, sizes and tokens', () => {
  assert.equal(labelFor({ key: 'type.weight.heading' }), 'Heading weight');
  assert.equal(labelFor({ key: 'type.size.16' }), 'Type size');
  assert.equal(labelFor({ key: 'tokens.color.brand.800' }), 'Token brand.800');
});

test('spacingRows lines two scales up on one axis', () => {
  const rows = spacingRows({ spacing: { scale: [4, 8] } }, { spacing: { scale: [8, 12] } });
  assert.deepEqual(rows, [
    { value: 4, a: true, b: false },
    { value: 8, a: true, b: true },
    { value: 12, a: false, b: true },
  ]);
});

test('paletteOf puts roles first and skips bad values', () => {
  const p = paletteOf({ roles: { primary: '#8A4FE0', text: null }, colors: [{ hex: '#8a4fe0' }, { hex: 'red' }, { hex: '#ffffff' }] });
  assert.deepEqual(p.map((c) => c.hex), ['#8a4fe0', '#ffffff']);
  assert.equal(p[0].role, 'primary');
});

test('inkOn picks readable text', () => {
  assert.equal(inkOn('#ffffff'), '#1c1f3b');
  assert.equal(inkOn('#1c1f3b'), '#ffffff');
});

test('toBuffer accepts the shapes a screenshot comes back in', () => {
  assert.equal(toBuffer(null), null);
  assert.equal(toBuffer(Buffer.from('ab')).toString(), 'ab');
  assert.equal(toBuffer({ type: 'Buffer', data: [97, 98] }).toString(), 'ab');
  assert.equal(toBuffer(Buffer.from('ab').toString('base64')).toString(), 'ab');
});

test('snapshotForPlan: stack versions and evidence only reach paid plans', async () => {
  const { snapshotForPlan } = await import('./core.js');
  const snap = {
    id: 's1', workspace_id: 'w1',
    data: { colors: [], stack: [{ id: 'next', group: 'framework', v: '14.2.3', k: 'exact' }], stackEvidence: { v: 1, items: { next: { c: 0.9, e: [['global', 'window.next']] } } } },
  };
  const calls = [];
  const dbFor = (plan) => ({ rpc: async (fn, args) => { calls.push([fn, args]); return { data: plan ? { plan } : null }; } });
  const user = { id: 'u1' };

  const free = await snapshotForPlan(dbFor('free'), user, snap);
  assert.deepEqual(free.data.stack, [{ id: 'next', group: 'framework' }]);
  assert.equal(free.data.stackEvidence, undefined);
  assert.ok(!JSON.stringify(free).includes('14.2.3'));
  assert.deepEqual(calls[0], ['vault_limits', { p_user: 'u1', p_workspace: 'w1' }], 'the plan of the snapshot\'s workspace');

  const unknown = await snapshotForPlan(dbFor(null), user, snap);
  assert.ok(!JSON.stringify(unknown).includes('14.2.3'), 'no plan read means free');

  const pro = await snapshotForPlan(dbFor('pro'), user, snap);
  assert.equal(pro, snap);
  assert.equal(await snapshotForPlan(dbFor('pro'), user, null), null);
});

test('show() writes a snapshot shadow as CSS, not JSON', () => {
  const v = { layers: [{ a: 0, x: 0, y: 0, blur: 0, color: '#000000', spread: 0 }, { a: 0.08, x: 0, y: 1, blur: 2, color: '#000000', spread: 0 }, { x: 0, y: 0, blur: 0, color: '#ebebeb', spread: 1 }] };
  assert.equal(show(v), '0 1px 2px 0 rgba(0, 0, 0, 0.08), 0 0 0 1px #ebebeb');
  assert.equal(show({ layers: [{ a: 0, color: '#000000' }] }), 'none');
});
