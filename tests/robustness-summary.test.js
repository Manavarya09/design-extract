// The sentences the CLI and the project page show, from real findings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { issueSentence, conditionHeadline, wcagSentences, shortSelector } from '../src/robustness/summary.js';

test('amazon.com at 320px: the headline names the element, its text and the overflow', () => {
  const c = {
    id: 'reflow320', status: 'fail',
    issues: [
      { type: 'overlap', severity: 'error', selector: 'div#glow-toaster-body > span', text: "We're showing you items / Coupons", detail: 'two pieces of text sit on top of each other' },
      { type: 'overflow-x', severity: 'error', selector: 'div#a-page > header#navbar-main', text: 'Deliver to India All', detail: 'extends 680px past the right edge', amount: 680 },
      { type: 'overflow-x', severity: 'error', selector: 'div#a-page > div#rhf', text: 'See personalized', detail: 'extends 620px past the right edge', amount: 620 },
    ],
  };
  assert.equal(conditionHeadline(c), 'At 320px the page scrolls sideways: "Deliver to India All" (div#a-page > header#navbar-main) extends 680px past the right edge. And 2 more problems.');
});

test('a sideways scroll caused by an off-screen box keeps the engine\'s explanation', () => {
  const s = issueSentence({ type: 'overflow-x', selector: 'div.skip', detail: 'the page scrolls sideways by 10000px because div.skip sits 10000px past the left edge' }, 'rtl');
  assert.equal(s, 'Right to left, the page scrolls sideways by 10000px because div.skip sits 10000px past the left edge.');
});

test('a page that ignores a preference says so instead of a bare pass', () => {
  assert.match(conditionHeadline({ id: 'dark', status: 'pass', issues: [], info: { responded: false } }), /does not respond to this preference/);
  assert.match(conditionHeadline({ id: 'zoom200', status: 'error', issues: [], note: 'did not take effect: text only grew from 16px to 17px' }), /not measured, did not take effect/);
  assert.equal(conditionHeadline({ id: 'reflow320', status: 'pass', issues: [] }), 'At 320px nothing scrolls sideways and no text is cut off.');
});

test('long selectors keep their last parts', () => {
  assert.equal(shortSelector('a > b > c', 60), 'a > b > c');
  const long = 'div.ImRUSq_root.ImRUSq_column > div.qM9FAa_messageHeader > span.sc-KOGVz.gOpqNx:nth-child(1)';
  assert.ok(shortSelector(long, 60).length <= 60);
  assert.ok(shortSelector(long, 60).endsWith('span.sc-KOGVz.gOpqNx:nth-child(1)'));
});

test('WCAG sentences lead with what has no focus indicator', () => {
  const lines = wcagSentences({
    focus: { issues: [{ type: 'focus-none', selector: 'input.a-button-input', text: 'Go' }, { type: 'focus-weak', selector: 'a', text: 'x' }] },
    targetSize: { failures: [{ selector: 'button.qM9FAa_headerButton', text: 'Add issue', width: 14, height: 14 }] },
    contrast: { failures: [{ type: 'contrast', severity: 'error', text: 'Fine print', selector: 'p', foreground: '#bbbbbb', background: '#ffffff', ratio: 1.92, needed: 4.5, count: 3 }] },
  });
  assert.deepEqual(lines, [
    '"Go" shows no change when it takes keyboard focus (2.4.7).',
    '"Add issue" is 14x14px with another target within 24px (2.5.8).',
    '"Fine print" is #bbbbbb on #ffffff at 1.92:1; it needs 4.5:1 (3 elements).',
  ]);
});
