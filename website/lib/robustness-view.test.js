import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  issueGroups, scoreTone, countsText, gridItems, cvdItems, signalNote, wcagRows, fileUrl, conditionName, STATUS_LABEL, issueCrop,
} from './robustness-view.js';

const run = {
  baseline: { shot: 'shots/baseline.jpg', issues: [] },
  conditions: [
    { id: 'dark', status: 'pass', score: 100, counts: { errors: 0, warns: 0 }, shot: 'shots/dark.jpg', issues: [] },
    { id: 'reflow320', status: 'fail', score: 72, counts: { errors: 2, warns: 1 }, shot: 'shots/reflow320.jpg', issues: [{ type: 'overflow-x', severity: 'error' }] },
  ],
  wcag22: {
    targetSize: { pass: false, checked: 9, failed: 3 }, focus: { pass: true, stops: 8, none: 0, obscured: 0, weak: 2 },
    contrast: { pass: false, pairs: 12, failures: [{}, {}] },
  },
  cvd: { files: { protanopia: 'cvd/protanopia.png', tritanopia: 'cvd/tritanopia.png' } },
};

test('the grid starts with the baseline and keeps matrix order, marking missing conditions skipped', () => {
  const g = gridItems(run);
  assert.equal(g[0].id, 'baseline');
  assert.deepEqual(g.slice(1).map((x) => x.id), ['rtl', 'zoom200', 'reflow320', 'forcedColors', 'reducedMotion', 'contrastMore', 'dark', 'longText']);
  assert.equal(g.find((x) => x.id === 'rtl').status, 'skipped');
  assert.equal(g.find((x) => x.id === 'reflow320').status, 'fail');
  assert.equal(g.find((x) => x.id === 'dark').shot, 'shots/dark.jpg');
});

test('a free run lists only the condition it ran', () => {
  const g = gridItems({ ...run, tier: 'free', conditions: [run.conditions[1]] });
  assert.deepEqual(g.map((x) => x.id), ['baseline', 'reflow320']);
});

test('expired files lose their thumbnail', () => {
  const g = gridItems(run, { 'shots/dark.jpg': false });
  assert.equal(g.find((x) => x.id === 'dark').shot, null);
  assert.equal(g.find((x) => x.id === 'reflow320').shot, 'shots/reflow320.jpg');
  assert.deepEqual(gridItems(null), []);
});

test('issues group by type, errors first, then by how many', () => {
  const groups = issueGroups([
    { type: 'truncated', severity: 'warn' }, { type: 'truncated', severity: 'warn' },
    { type: 'clipped', severity: 'error' }, { type: 'overlap', severity: 'error' }, { type: 'overlap', severity: 'error' },
  ]);
  assert.deepEqual(groups.map((g) => g.type), ['overlap', 'clipped', 'truncated']);
  assert.equal(groups[0].label, 'Overlapping text');
  assert.equal(groups[0].items.length, 2);
});

test('wording', () => {
  assert.equal(countsText({ errors: 2, warns: 1 }), '2 errors, 1 warning');
  assert.equal(countsText({ errors: 1 }), '1 error');
  assert.equal(countsText({}), 'No problems');
  assert.equal(scoreTone(95), 'lime');
  assert.equal(scoreTone(75), 'purple');
  assert.equal(scoreTone(40), 'grey');
  assert.equal(scoreTone(null), 'grey');
  assert.equal(STATUS_LABEL.fail, 'Fail');
  assert.equal(conditionName('reflow320'), '320px');
});

test('colour-vision items, WCAG rows, file urls', () => {
  assert.deepEqual(cvdItems(run).map((x) => x.label), ['Protanopia', 'Tritanopia']);
  const rows = wcagRows(run);
  assert.deepEqual(rows.map((r) => [r.id, r.pass]), [['target', false], ['focus', true], ['contrast', false]]);
  assert.match(rows[0].text, /3 of 9/);
  assert.match(rows[1].text, /2 thin or pale/);
  assert.deepEqual(wcagRows({}), []);
  assert.equal(fileUrl('p1', 'r1', 'shots/a.jpg'), '/api/vault/projects/p1/robustness?run=r1&f=shots%2Fa.jpg');
});

test('the signal note is quiet unless something got worse', () => {
  assert.equal(signalNote(null), null);
  assert.equal(signalNote({ level: 'none' }), null);
  assert.equal(signalNote({ level: 'minor', first: true }), null);
  assert.equal(signalNote({ level: 'major', summary: 'score down 12 to 70' }).tone, 'major');
  assert.equal(signalNote({ level: 'minor', summary: 's' }).tone, 'minor');
});

// Real issue boxes: amazon.com's header at 320px (a 1000px wide page, the
// picture 1000px wide) and a box below the 2400px picture.
test('issueCrop frames the issue on the stored screenshot', () => {
  const shot = { width: 1000, height: 2400 };
  const c = issueCrop({ x: 0, y: 0, w: 1000, h: 99 }, shot);
  assert.deepEqual([c.x, c.y, c.w], [0, 0, 1000]);
  assert.ok(c.h >= 99 && c.h <= 360);
  assert.deepEqual(c.mark, { x: 0, y: 0, w: 1000, h: 99 });
  const small = issueCrop({ x: 900, y: 500, w: 14, h: 14 }, shot);
  assert.equal(small.w, 220);
  assert.ok(small.x + small.w <= 1000 && small.mark.x >= 0);
  assert.equal(issueCrop({ x: 10, y: 3000, w: 10, h: 10 }, shot), null);
  assert.equal(issueCrop(null, shot), null);
});

test('grid items carry the condition\'s headline', () => {
  const items = gridItems({ baseline: { shot: 'b.jpg' }, conditions: [{ id: 'reflow320', status: 'fail', issues: [{ type: 'overflow-x', severity: 'error', selector: 'header#nav', text: 'Deliver to', detail: 'extends 680px past the right edge', amount: 680 }] }] });
  assert.match(items.find((i) => i.id === 'reflow320').headline, /^At 320px the page scrolls sideways: "Deliver to" \(header#nav\) extends 680px/);
});
