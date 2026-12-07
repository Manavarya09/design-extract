import { test } from 'node:test';
import assert from 'node:assert/strict';
import { phaseIndex, progressPct, ordinal, queueText, heatLevel, specimenStyle, stopText, pagePath, PHASES } from './deep/view.js';
import { publicJob, deepRefusal } from './deep/api.js';

test('queue wording', () => {
  assert.equal(queueText(1), 'You are next in line.');
  assert.equal(queueText(2), 'You are 2nd in line.');
  assert.equal(queueText(13), 'You are 13th in line.');
  assert.equal(queueText(null), 'Waiting for a worker.');
  assert.equal(ordinal(21), '21st');
});

test('progress moves forward through the phases', () => {
  const job = (status, progress) => ({ status, progress });
  assert.equal(phaseIndex(job('queued', {})), 0);
  assert.equal(phaseIndex(job('running', { phase: 'crawling' })), 3);
  assert.equal(phaseIndex(job('done', {})), PHASES.length);
  const steps = [
    job('queued', {}), job('running', { phase: 'discovering' }), job('running', { phase: 'probing', discovered: 100, probed: 50 }),
    job('running', { phase: 'crawling', sampled: 50, done: 25 }), job('running', { phase: 'finishing' }), job('done', {}),
  ].map(progressPct);
  assert.deepEqual([...steps].sort((a, b) => a - b), steps);
  assert.equal(steps.at(-1), 100);
});

test('heat levels', () => {
  assert.deepEqual([0, 0.01, 0.1, 0.2, 0.5].map(heatLevel), [0, 1, 2, 3, 4]);
});

test('specimen styles are bounded so a huge radius or padding cannot break the layout', () => {
  const s = specimenStyle({ bg: '#4f46e5', color: '#fff', radius: 9999, pad: [200, 300, 200, 300], fontSize: 90, fontWeight: 600, border: { w: 40, color: '#000' }, shadow: true });
  assert.equal(s.borderRadius, 999);
  assert.equal(s.padding, '28px 40px 28px 40px');
  assert.equal(s.fontSize, 20);
  assert.equal(s.border, '4px solid #000');
});

test('small helpers', () => {
  assert.match(stopText('time'), /time limit/);
  assert.equal(stopText(null), null);
  assert.equal(pagePath('https://e.com/a/b?c=1'), '/a/b?c=1');
});

test('API helpers: refusals and the public job shape', async () => {
  assert.equal(deepRefusal({ message: 'deep_not_allowed' }).status, 402);
  assert.equal((await deepRefusal({ message: 'deep_not_allowed' }).json()).code, 'pro_only');
  assert.equal(deepRefusal({ message: 'deep_busy' }).status, 409);
  assert.equal(deepRefusal({ message: 'something else' }), null);
  const j = publicJob({ id: 'x', project_id: 'p', url: 'u', status: 'queued', max_pages: 50, units: 5, run_id: 99, user_id: 'secret', report: { big: 1 } }, 2);
  assert.equal(j.queue_position, 2);
  assert.ok(!('run_id' in j) && !('user_id' in j) && !('report' in j));
});
