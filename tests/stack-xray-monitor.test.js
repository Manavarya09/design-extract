import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { detectStack, signalsFromHtml, getSignatures, stackSnapshotFields, diffStack, versionMove, stackLine } from '../src/stack-xray/index.js';
import { toSnapshot, hashSnapshot, diffSnapshots, summarizeDiff } from '../src/snapshot/index.js';

const FIX = join(dirname(fileURLToPath(import.meta.url)), 'fixtures', 'stack-xray');
const sigs = getSignatures();

function page(name, extra = {}) {
  return detectStack(signalsFromHtml(readFileSync(join(FIX, 'pages', name), 'utf8'), extra));
}

// ----------------------------------------------------- snapshots and monitor

test('stackSnapshotFields keeps compact stack and separate evidence', () => {
  const r = page('next-tailwind-shadcn.html');
  const f = stackSnapshotFields(r);
  assert.ok(Array.isArray(f.stack) && f.stack.length > 5);
  assert.deepEqual(Object.keys(f.stack[0]).sort(), ['group', 'id', 'k', 'v']);
  assert.equal(f.stackEvidence.sig, sigs.version);
  assert.ok(f.stackEvidence.items.next.e.length <= 3);
  assert.ok(f.stackEvidence.items.next.x.buildId);
  assert.deepEqual(stackSnapshotFields(null), {});
});

test('the snapshot hash ignores evidence (build ids change on every deploy) but not the stack', () => {
  const design = { meta: { url: 'https://acme.example/' } };
  const a = toSnapshot({ ...design, stackXray: page('next-tailwind-shadcn.html') }, { url: 'https://acme.example/' });
  const b = JSON.parse(JSON.stringify(a));
  b.stackEvidence.items.next.x.buildId = 'another-deploy';
  b.stackEvidence.items.next.c = 0.7;
  assert.equal(hashSnapshot(a), hashSnapshot(b));
  b.stack = b.stack.map((d) => (d.id === 'next' ? { ...d, v: '15.0.0' } : d));
  assert.notEqual(hashSnapshot(a), hashSnapshot(b));
});

test('a snapshot without stack detection has no stack fields', () => {
  const s = toSnapshot({ meta: { url: 'https://x.example/' } }, { url: 'https://x.example/' });
  assert.ok(!('stack' in s));
  assert.ok(!('stackEvidence' in s));
});

const item = (id, group, v = null, k = v ? 'exact' : null) => ({ id, group, v, k });

test('versionMove compares exact versions fully and others by major only', () => {
  assert.equal(versionMove(item('a', 'x', '13.4.1'), item('a', 'x', '14.0.0')), 'major');
  assert.equal(versionMove(item('a', 'x', '14.0.1'), item('a', 'x', '14.2.0')), 'minor');
  assert.equal(versionMove(item('a', 'x', '14.2.1'), item('a', 'x', '14.2.3')), 'patch');
  assert.equal(versionMove(item('a', 'x', '14.2.3'), item('a', 'x', '14.2.3')), null);
  assert.equal(versionMove(item('a', 'x', '3.4+', 'floor'), item('a', 'x', '3.3+', 'floor')), null);
  assert.equal(versionMove(item('a', 'x', '3.4.1'), item('a', 'x', '3.x', 'major')), null);
  assert.equal(versionMove(item('a', 'x', '3.4+', 'floor'), item('a', 'x', '4.0+', 'floor')), 'major');
  assert.equal(versionMove(item('a', 'x', null), item('a', 'x', '1.0.0')), null);
});

test('diffStack: framework and CSS swaps are major, small things are not', () => {
  const before = [item('next', 'framework', '13.5.0'), item('tailwind', 'css', '3.4.1'), item('lucide', 'icons'), item('hotjar', 'analytics'), item('react', 'library')];
  const after = [item('nuxt', 'framework', '3.11.0'), item('tailwind', 'css', '4.0.9'), item('fontawesome', 'icons'), item('react', 'library')];
  const changes = diffStack(before, after);
  const by = Object.fromEntries(changes.map((c) => [c.key, c]));
  assert.equal(by['stack.next'].kind, 'removed');
  assert.equal(by['stack.next'].severity, 'major');
  assert.equal(by['stack.nuxt'].kind, 'added');
  assert.equal(by['stack.nuxt'].severity, 'major');
  assert.equal(by['stack.tailwind'].severity, 'major');
  assert.equal(by['stack.tailwind'].from, '3.4.1');
  assert.equal(by['stack.tailwind'].to, '4.0.9');
  assert.equal(by['stack.lucide'].severity, 'minor');
  assert.equal(by['stack.fontawesome'].severity, 'minor');
  assert.equal(by['stack.hotjar'].severity, 'patch');
  assert.ok(!by['stack.react']);
  assert.ok(changes.every((c) => c.category === 'stack'));
});

test('diffStack: minor and patch bumps are graded by group', () => {
  const mk = (v) => [item('next', 'framework', v), item('mui', 'component', v)];
  const minor = diffStack(mk('14.0.0'), mk('14.2.0'));
  assert.equal(minor.find((c) => c.key === 'stack.next').severity, 'minor');
  assert.equal(minor.find((c) => c.key === 'stack.mui').severity, 'patch');
  const patch = diffStack(mk('14.2.0'), mk('14.2.3'));
  assert.equal(patch.find((c) => c.key === 'stack.next').severity, 'patch');
});

test('diffStack: no list on either side means no change', () => {
  assert.deepEqual(diffStack(undefined, [item('next', 'framework', '14.0.0')]), []);
  assert.deepEqual(diffStack([item('next', 'framework', '14.0.0')], undefined), []);
});

test('the monitor diff includes stack changes and leaves the score alone', () => {
  const base = toSnapshot({ meta: { url: 'https://x.example/' } }, { url: 'https://x.example/' });
  const a = { ...base, stack: [item('next', 'framework', '13.5.0'), item('tailwind', 'css', '3.4.1')] };
  const b = { ...base, stack: [item('next', 'framework', '14.2.3'), item('tailwind', 'css', '3.4.1'), item('framer-motion', 'animation')] };
  const diff = diffSnapshots(a, b);
  const keys = diff.changes.map((c) => c.key);
  assert.deepEqual(keys.filter((k) => k.startsWith('stack.')), ['stack.next', 'stack.framer-motion']);
  assert.equal(diff.severity, 'major');
  assert.equal(diff.score, 0);
  assert.deepEqual(summarizeDiff(diff), ['Next.js 13.5.0 → 14.2.3', 'Framer Motion appeared']);
  // older snapshots without a stack list never produce stack changes
  assert.equal(diffSnapshots(base, b).changes.length, 0);
  assert.equal(diffSnapshots(a, base).changes.length, 0);
});

test('stackLine reads naturally', () => {
  assert.equal(stackLine({ key: 'stack.tailwind', kind: 'changed', from: '3.4.1', to: '4.0.0' }), 'Tailwind CSS 3.4.1 → 4.0.0');
  assert.equal(stackLine({ key: 'stack.vercel', kind: 'removed', from: null, to: null }), 'Vercel vanished');
});
