import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isSafeTrigger, planTriggers, isBlockedNavigation, DEFAULT_CAPS } from '../src/deep/safe-triggers.js';

const page = 'https://example.com/pricing';
const ok = (d, o) => isSafeTrigger(d, { pageUrl: page, ...o });

test('a plain button that opens a menu is safe', () => {
  assert.equal(ok({ tag: 'button', text: 'Products', ariaLabel: '' }).ok, true);
});

test('submit buttons and anything inside a form are refused', () => {
  assert.equal(ok({ tag: 'button', type: 'submit', text: 'Go' }).ok, false);
  assert.equal(ok({ tag: 'button', text: 'Next', inForm: true }).ok, false);
  assert.equal(ok({ tag: 'button', text: 'Next', hasFormAction: true }).ok, false);
  assert.equal(ok({ tag: 'input', type: 'checkbox' }).ok, false);
  assert.equal(ok({ tag: 'div', editable: true }).ok, false);
});

test('off-origin and non-http links are refused', () => {
  assert.match(ok({ tag: 'a', href: 'https://other.com/x', text: 'Docs' }).reason, /off-origin/);
  assert.match(ok({ tag: 'a', href: 'mailto:hi@example.com', text: 'Mail' }).reason, /link/);
  assert.match(ok({ tag: 'a', href: 'javascript:void(0)', text: 'Open' }).reason, /javascript/);
  assert.match(ok({ tag: 'a', href: 'tel:+1555', text: 'Call' }).reason, /tel/);
  assert.match(ok({ tag: 'a', href: 'data:text/html,hi', text: 'x' }).reason, /data/);
});

test('same-origin links are only allowed when they stay on the page', () => {
  assert.equal(ok({ tag: 'a', href: '#faq', text: 'FAQ' }).ok, true);
  assert.equal(ok({ tag: 'a', href: '/pricing#faq', text: 'FAQ' }).ok, true);
  assert.match(ok({ tag: 'a', href: '/about', text: 'About' }).reason, /navigates/);
  assert.match(ok({ tag: 'a', href: '/pricing?plan=pro', text: 'Pro' }).reason, /navigates/);
});

test('new-tab links and downloads are refused', () => {
  assert.match(ok({ tag: 'a', href: '#x', target: '_blank', text: 'x' }).reason, /new tab/);
  assert.match(ok({ tag: 'a', href: '#x', download: '', text: 'x' }).reason, /download/);
});

test('risky labels are refused whatever the markup', () => {
  for (const label of ['Delete account', 'Log out', 'Sign out', 'Buy now', 'Checkout', 'Subscribe', 'Send message', 'Place order', 'Add to cart', 'Download PDF', 'Accept all', 'Confirm']) {
    assert.equal(ok({ tag: 'button', text: label }).ok, false, label);
  }
  // The aria-label counts too.
  assert.equal(ok({ tag: 'button', text: '', ariaLabel: 'Delete item' }).ok, false);
});

test('ordinary labels that merely contain risky letters pass', () => {
  assert.equal(ok({ tag: 'button', text: 'Payments overview menu' }).ok, true); // "payments" is not the word "pay"
  assert.equal(ok({ tag: 'button', text: 'Pay now' }).ok, false);
  assert.equal(ok({ tag: 'button', text: 'Pricing' }).ok, true);
  assert.equal(ok({ tag: 'button', text: 'Resources' }).ok, true);
  assert.equal(ok({ tag: 'button', text: 'Sendai' }).ok, true);
});

test('disabled controls are refused, in both actions', () => {
  assert.equal(ok({ tag: 'button', text: 'Menu', disabled: true }).ok, false);
  assert.equal(ok({ tag: 'button', text: 'Menu', disabled: true }, { action: 'hover' }).ok, false);
});

test('hovering is allowed on links that clicking would not be', () => {
  const link = { tag: 'a', href: 'https://other.com', text: 'Delete me' };
  assert.equal(ok(link).ok, false);
  assert.equal(ok(link, { action: 'hover' }).ok, true);
});

test('planTriggers applies the safe filter and every cap', () => {
  const cands = [
    { kind: 'menu', tag: 'button', text: 'Products' },
    { kind: 'menu', tag: 'button', text: 'Products' },            // duplicate
    { kind: 'modal', tag: 'button', text: 'Contact sales' },
    { kind: 'modal', tag: 'button', text: 'Delete project' },     // unsafe
    { kind: 'tab', tag: 'button', text: 'A', group: 't1' },
    { kind: 'tab', tag: 'button', text: 'B', group: 't1' },
    { kind: 'tab', tag: 'button', text: 'C', group: 't1' },
    { kind: 'tab', tag: 'button', text: 'D', group: 't1' },       // over the tablist cap
    { kind: 'what', tag: 'button', text: 'x' },                   // unknown kind
  ];
  const { chosen, skipped } = planTriggers(cands, { pageUrl: page });
  assert.deepEqual(chosen.map((c) => c.text), ['Products', 'Contact sales', 'A', 'B', 'C']);
  const reasons = skipped.map((s) => s.reason);
  assert.ok(reasons.some((r) => /delete/.test(r)));
  assert.ok(reasons.includes('tablist cap'));
  assert.ok(reasons.includes('unknown kind'));
});

test('planTriggers stops at the total and per-kind caps', () => {
  const many = Array.from({ length: 40 }, (_, i) => ({ kind: ['menu', 'accordion', 'tooltip', 'modal'][i % 4], tag: 'button', text: `Item ${i}` }));
  const { chosen, skipped } = planTriggers(many, { pageUrl: page, caps: { total: 8, perKind: 3 } });
  assert.equal(chosen.length, 8);
  assert.ok(chosen.every((c, _, a) => a.filter((x) => x.kind === c.kind).length <= 3));
  assert.ok(skipped.some((s) => /cap/.test(s.reason)));
  assert.equal(DEFAULT_CAPS.total, 24);
});

test('navigations away from the page are blocked, hash changes are not', () => {
  assert.equal(isBlockedNavigation('https://example.com/pricing', page), false);
  assert.equal(isBlockedNavigation('https://example.com/pricing#faq', page), false);
  assert.equal(isBlockedNavigation('https://example.com/other', page), true);
  assert.equal(isBlockedNavigation('https://evil.com/pricing', page), true);
  assert.equal(isBlockedNavigation('mailto:a@b.c', page), true);
  assert.equal(isBlockedNavigation('not a url', page), true);
});
