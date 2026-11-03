import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { verifyWebhook, profileUpdateFor, checkoutBody, planForProduct } from './billing.js';

const SECRET = `whsec_${Buffer.from('test-signing-key').toString('base64')}`;

function signed(body, { id = 'msg_1', ts = Math.floor(Date.now() / 1000), secret = SECRET } = {}) {
  const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64');
  const sig = createHmac('sha256', key).update(`${id}.${ts}.${body}`).digest('base64');
  return new Headers({ 'webhook-id': id, 'webhook-timestamp': String(ts), 'webhook-signature': `v1,${sig}` });
}

test('accepts a correctly signed webhook', () => {
  const body = '{"type":"subscription.active"}';
  assert.equal(verifyWebhook(signed(body), body, SECRET), true);
});

test('accepts when any of several signatures matches', () => {
  const body = '{}';
  const h = signed(body);
  h.set('webhook-signature', `v1,AAAA ${h.get('webhook-signature')}`);
  assert.equal(verifyWebhook(h, body, SECRET), true);
});

test('rejects a tampered body', () => {
  const h = signed('{"a":1}');
  assert.equal(verifyWebhook(h, '{"a":2}', SECRET), false);
});

test('rejects a stale timestamp', () => {
  const body = '{}';
  const h = signed(body, { ts: Math.floor(Date.now() / 1000) - 600 });
  assert.equal(verifyWebhook(h, body, SECRET), false);
});

test('rejects when the secret is missing', () => {
  const body = '{}';
  assert.equal(verifyWebhook(signed(body), body, ''), false);
});

test('subscription.active marks the user active with their period end', () => {
  const change = profileUpdateFor({
    type: 'subscription.active',
    data: {
      subscription_id: 'sub_1',
      customer: { customer_id: 'cus_1' },
      next_billing_date: '2026-12-03T00:00:00Z',
      metadata: { user_id: 'u1' },
    },
  });
  assert.equal(change.userId, 'u1');
  assert.equal(change.update.subscription_status, 'active');
  assert.equal(change.update.dodo_customer_id, 'cus_1');
  assert.equal(change.update.current_period_end, '2026-12-03T00:00:00Z');
});

test('cancel and expiry map to their own statuses', () => {
  const data = { metadata: { user_id: 'u1' } };
  assert.equal(profileUpdateFor({ type: 'subscription.cancelled', data }).update.subscription_status, 'cancelled');
  assert.equal(profileUpdateFor({ type: 'subscription.expired', data }).update.subscription_status, 'expired');
  assert.equal(profileUpdateFor({ type: 'subscription.on_hold', data }).update.subscription_status, 'on_hold');
});

test('ignores events without a user or outside subscriptions', () => {
  assert.equal(profileUpdateFor({ type: 'subscription.active', data: {} }), null);
  assert.equal(profileUpdateFor({ type: 'payment.succeeded', data: { metadata: { user_id: 'u1' } } }), null);
});

const ENV = {
  DODO_PRODUCT_ID_MONTHLY: 'pdt_month',
  DODO_PRODUCT_ID_YEARLY: 'pdt_year',
  SITE_URL: 'https://designlang.app/',
};

test('checkout body for monthly carries the monthly product and plan metadata', () => {
  const body = checkoutBody({ id: 'u1', email: 'a@b.co' }, null, 'month', ENV);
  assert.deepEqual(body.product_cart, [{ product_id: 'pdt_month', quantity: 1 }]);
  assert.deepEqual(body.customer, { email: 'a@b.co' });
  assert.deepEqual(body.metadata, { user_id: 'u1', plan_id: 'pro_monthly', plan: 'pro', interval: 'month' });
  assert.equal(body.return_url, 'https://designlang.app/account?checkout=done');
  assert.equal(body.cancel_url, 'https://designlang.app/pricing');
});

test('checkout body for yearly uses the yearly product and reuses a known customer', () => {
  const body = checkoutBody({ id: 'u1', email: 'a@b.co' }, { dodo_customer_id: 'cus_9' }, 'year', ENV);
  assert.equal(body.product_cart[0].product_id, 'pdt_year');
  assert.deepEqual(body.customer, { customer_id: 'cus_9' });
  assert.equal(body.metadata.plan_id, 'pro_yearly');
  assert.equal(body.metadata.interval, 'year');
});

test('checkout refuses an unknown interval or an unset product', () => {
  assert.throws(() => checkoutBody({ id: 'u1' }, null, 'week', ENV), /interval/);
  assert.throws(() => checkoutBody({ id: 'u1' }, null, 'year', { DODO_PRODUCT_ID_MONTHLY: 'x' }), /yearly/);
});

test('product ids map to the pro plan and its interval', () => {
  assert.deepEqual(planForProduct('pdt_month', ENV), { plan: 'pro', interval: 'month' });
  assert.deepEqual(planForProduct('pdt_year', ENV), { plan: 'pro', interval: 'year' });
  assert.equal(planForProduct('pdt_old_five_dollar', ENV), null);
  assert.equal(planForProduct(undefined, ENV), null);
});

test('webhook maps the subscription product to paid_plan and interval', () => {
  const event = (product_id) => ({
    type: 'subscription.active',
    data: { product_id, subscription_id: 'sub_1', metadata: { user_id: 'u1' } },
  });
  const yearly = profileUpdateFor(event('pdt_year'), ENV).update;
  assert.equal(yearly.paid_plan, 'pro');
  assert.equal(yearly.billing_interval, 'year');
  const monthly = profileUpdateFor(event('pdt_month'), ENV).update;
  assert.equal(monthly.billing_interval, 'month');
});

test('webhook falls back to checkout metadata, and leaves the plan alone when unknown', () => {
  const fromMeta = profileUpdateFor(
    { type: 'subscription.renewed', data: { product_id: 'pdt_other', metadata: { user_id: 'u1', plan_id: 'pro_yearly' } } }, ENV
  ).update;
  assert.equal(fromMeta.billing_interval, 'year');
  const unknown = profileUpdateFor(
    { type: 'subscription.renewed', data: { product_id: 'pdt_other', metadata: { user_id: 'u1' } } }, ENV
  ).update;
  assert.equal(unknown.paid_plan, null); // null fields are dropped before the update
  assert.equal(unknown.billing_interval, null);
  const bogus = profileUpdateFor(
    { type: 'subscription.renewed', data: { metadata: { user_id: 'u1', plan_id: 'pro_legacy' } } }, ENV
  ).update;
  assert.equal(bogus.paid_plan, null);
});
