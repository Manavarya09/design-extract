// Market Intel: pricing tables parsed into plans, on three fixture pages
// built like the pricing pages of Stripe (per-transaction plus "Contact
// sales"), Linear (seat prices split across spans, a comparison table under
// the cards) and Notion (cards with a monthly/yearly toggle, a hidden
// monthly price, a cookie dialog and a testimonial carousel with prices in it).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseHtml } from './intel/tree.js';
import { diffPricing, extractPricing, parseAmount, priceLabel, pricesIn } from './intel/pricing.js';

const fixture = (name) => parseHtml(readFileSync(new URL(`./intel/fixtures/${name}.html`, import.meta.url), 'utf8'));
const brief = (p) => p.plans.map((x) => [x.name, x.price.kind, x.price.amount, x.price.period, x.price.unit]);

test('Stripe-style: a per-transaction plan and a custom plan', () => {
  const p = extractPricing(fixture('pricing-stripe-style'));
  assert.deepEqual(brief(p), [['Standard', 'usage', 2.9, null, 'transaction'], ['Customize', 'custom', null, null, null]]);
  assert.equal(p.plans[0].price.text, '2.9% + 30¢');
  assert.equal(p.plans[1].price.text, 'Contact sales');
  assert.deepEqual(p.plans[0].features, ['No setup fees', 'No monthly fees', 'No hidden fees']);
  assert.equal(p.plans[0].cta, 'Get started');
});

test('Stripe-style: the testimonial "$40,000" and the script text are never read as a plan', () => {
  const p = extractPricing(fixture('pricing-stripe-style'));
  assert.equal(p.plans.length, 2);
  assert.ok(!JSON.stringify(p).includes('40,000'));
  assert.ok(!JSON.stringify(p).includes('99'));
});

test('Linear-style: seat prices split over spans, billing note, badge, comparison table ignored', () => {
  const p = extractPricing(fixture('pricing-linear-style'));
  assert.deepEqual(brief(p), [
    ['Free', 'free', 0, null, null],
    ['Basic', 'flat', 10, 'month', 'seat'],
    ['Business', 'flat', 16, 'month', 'seat'],
    ['Enterprise', 'custom', null, null, null],
  ]);
  assert.equal(p.plans[1].billing, 'yearly');
  assert.equal(p.plans[2].badge, 'Most popular');
  assert.equal(p.plans[3].cta, 'Request trial');
  assert.equal(p.plans[2].features.length, 6);
  assert.equal(p.currency, 'USD');
});

test('Notion-style: toggle seen, hidden monthly price not read, badge kept off the name', () => {
  const p = extractPricing(fixture('pricing-notion-style'));
  assert.deepEqual(brief(p), [
    ['Free', 'free', 0, 'month', 'seat'],
    ['Plus', 'flat', 10, 'month', 'seat'],
    ['Business', 'flat', 20, 'month', 'seat'],
    ['Enterprise', 'custom', null, null, null],
  ]);
  assert.equal(p.toggle, true);
  assert.deepEqual(p.plans[1].alt, []);            // "$12 billed monthly" is display:none
  assert.equal(p.plans[2].badge, 'Recommended');
  assert.ok(p.confidence >= 0.8);
});

test('a footnote marker is not part of the plan name', () => {
  const p = extractPricing(parseHtml(readFileSync(new URL('./intel/fixtures/pricing-notion-style.html', import.meta.url), 'utf8').replace('<h2>Plus</h2>', '<h2>Plus*</h2>')));
  assert.equal(p.plans[1].name, 'Plus');
});

test('a page without a pricing table has no plans', () => {
  assert.equal(extractPricing(parseHtml('<main><h1>Ship faster</h1><p>Teams save $2M a year.</p><ul><li>Free trial</li><li>Fast</li></ul></main>')), null);
});

test('amounts in US and European notation', () => {
  assert.equal(parseAmount('1,200'), 1200);
  assert.equal(parseAmount('1.200,50'), 1200.5);
  assert.equal(parseAmount('10,50'), 10.5);
  assert.equal(parseAmount('19.99'), 19.99);
  assert.deepEqual(pricesIn('From €8 per user / month').map((p) => [p.amount, p.currency, p.period, p.unit]), [[8, 'EUR', 'month', 'seat']]);
  assert.deepEqual(pricesIn('We raised $50M from investors'), []);
});

test('diff: a price rise, a new tier, a removed tier', () => {
  const before = extractPricing(fixture('pricing-linear-style'));
  const after = structuredClone(before);
  after.plans[2].price = { ...after.plans[2].price, amount: 18, text: '$18' };
  after.plans.splice(3, 0, { ...structuredClone(after.plans[2]), name: 'Scale', key: 'scale', price: { ...after.plans[2].price, amount: 30, text: '$30' } });
  after.plans = after.plans.filter((x) => x.key !== 'free');
  const changes = diffPricing(before, after);
  assert.deepEqual(changes.map((c) => [c.kind, c.severity, c.from, c.to]), [
    ['price_changed', 'high', '$16 per seat /mo', '$18 per seat /mo'],
    ['tier_removed', 'high', 'Free', null],
    ['tier_added', 'high', null, 'Scale'],
  ]);
  assert.equal(changes[0].facts.change_pct, 13);
  assert.equal(changes[0].facts.direction, 'up');
});

test('diff: the toggle flipping between monthly and yearly is not a price change', () => {
  const a = { plans: [{ name: 'Plus', key: 'plus', price: { kind: 'flat', text: '$10', amount: 10, currency: 'USD', period: 'month', unit: 'seat' }, alt: [12], features: [] }, { name: 'Free', key: 'free', price: { kind: 'free', amount: 0 }, alt: [], features: [] }] };
  const b = structuredClone(a);
  b.plans[0].price = { ...b.plans[0].price, amount: 12, text: '$12' };
  b.plans[0].alt = [10];
  assert.deepEqual(diffPricing(a, b), []);
});

test('diff: a renamed tier at the same price is one rename, not add plus remove', () => {
  const a = extractPricing(fixture('pricing-notion-style'));
  const b = structuredClone(a);
  b.plans[1] = { ...b.plans[1], name: 'Plus Team', key: 'plus team' };
  const changes = diffPricing(a, b);
  assert.deepEqual(changes.map((c) => [c.kind, c.from, c.to]), [['tier_renamed', 'Plus', 'Plus Team']]);
});

test('diff: "Unlimited charts" becoming "Charts" is a new limit, not just a feature edit', () => {
  const a = extractPricing(fixture('pricing-notion-style'));
  const b = structuredClone(a);
  a.plans[1].features = [...a.plans[1].features, 'Unlimited charts'];
  b.plans[1].features = ['Unlimited blocks for teams', 'File uploads', '30 day page history', 'Charts'];
  a.plans[1].features[1] = 'Unlimited file uploads';
  const [c] = diffPricing(a, b);
  assert.equal(c.kind, 'features_changed');
  assert.equal(c.severity, 'medium');
  assert.deepEqual(c.facts.limited_items, ['File uploads', 'Charts']);
});

test('diff: free to paid and per-seat to flat are price model changes', () => {
  const a = extractPricing(fixture('pricing-linear-style'));
  const b = structuredClone(a);
  b.plans[1].price = { ...b.plans[1].price, unit: null };
  const [c] = diffPricing(a, b);
  assert.equal(c.kind, 'price_model_changed');
  assert.equal(priceLabel(b.plans[1].price), '$10 /mo');
});
