import test from 'node:test';
import assert from 'node:assert/strict';
import { contentHash, stableStringify } from './core.js';
import { toSnapshot, diffSnapshots, changeKeys, annotateDiff } from '../../../src/snapshot/index.js';
import { groupChanges, categoryOf, labelFor, spacingRows, paletteOf, verdict, inkOn, collapsePalette, groupSuppressed, show, shadowCss } from './view.js';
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

// tailwindcss.com captured before and after the lab() parser fix: fourteen
// palette colours appeared at once. The compare page must read as a handful
// of rows a design lead would forward, not thirty engine keys.
test('compare view: annotated, roles first, palette collapsed, noise grouped', () => {
  const a = { roles: { primary: '#000d1a', background: '#000000', text: '#000000' }, colors: [{ hex: '#000000', share: 0.5, count: 800 }, { hex: '#ffffff', share: 0.47, count: 179 }] };
  const hexes = ['#00a6f4', '#1e2939', '#364153', '#4a5565', '#6a7282'];
  const b = { roles: { primary: '#00bcff', background: '#f8fafc', text: '#030712' }, colors: [{ hex: '#f8fafc', share: 0.75, count: 414 }, ...hexes.map((hex) => ({ hex, share: 0.006, count: 30 })), { hex: '#cad5e2', share: 0.0001, count: 2 }] };
  const d = annotateDiff(diffSnapshots(a, b));
  assert.match(d.headline, /^Primary colour changed \(#000d1a → #00bcff/);
  assert.ok(d.changes.every((c) => c.label && !/\./.test(c.label) && c.sentence));
  const groups = groupChanges(collapsePalette(d.changes));
  const colour = groups.find((g) => g.id === 'colors').changes;
  assert.deepEqual(colour.slice(0, 3).map((c) => c.key), ['colors.role.primary', 'colors.role.background', 'colors.role.text']);
  const strip = colour.find((c) => c.palette);
  assert.equal(strip.label, '5 palette colours');
  assert.deepEqual([...strip.hexes].sort(), hexes);
  const held = groupSuppressed(d.suppressed);
  assert.ok(held.every((g) => g.why && !/-/.test(g.why.split(' ')[0])));
});

test('values show with units, and shadows as CSS', () => {
  assert.equal(show(72, 'type.size.h1'), '72px');
  assert.equal(show(200, 'motion.duration:200'), '200ms');
  assert.equal(show(3, 'components.buttons'), '3');
  assert.equal(shadowCss({ layers: [{ x: 0, y: 4, blur: 10, spread: 0, color: '#000000', a: 0.4 }, { x: 0, y: -1, blur: 0, spread: 0, color: '#5200ff', inset: true }] }),
    '0px 4px 10px 0px rgba(0, 0, 0, 0.4), inset 0px -1px 0px 0px #5200ff');
});
