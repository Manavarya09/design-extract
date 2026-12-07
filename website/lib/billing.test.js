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
  assert.equal(body.return_url, 'https://app.designlang.app/?welcome=pro');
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

// ---- Team and Agency ----

import { subscriptionChangeFor, productIdFor, billingConfigured, planIdFor } from './billing.js';

const TEAM_ENV = {
  ...ENV,
  DODO_API_KEY: 'k',
  DODO_PRODUCT_ID_TEAM_MONTHLY: 'pdt_team_m',
  DODO_PRODUCT_ID_TEAM_YEARLY: 'pdt_team_y',
  DODO_PRODUCT_ID_AGENCY_MONTHLY: 'pdt_agency_m',
  DODO_PRODUCT_ID_AGENCY_YEARLY: 'pdt_agency_y',
};

test('every plan and interval has its own product env var', () => {
  assert.equal(productIdFor('month', TEAM_ENV, 'team'), 'pdt_team_m');
  assert.equal(productIdFor('year', TEAM_ENV, 'team'), 'pdt_team_y');
  assert.equal(productIdFor('month', TEAM_ENV, 'agency'), 'pdt_agency_m');
  assert.equal(productIdFor('year', TEAM_ENV, 'agency'), 'pdt_agency_y');
  assert.equal(productIdFor('month', TEAM_ENV), 'pdt_month', 'pro is the default');
  assert.equal(productIdFor('month', {}, 'team'), null);
  assert.equal(productIdFor('month', TEAM_ENV, 'enterprise'), null);
  assert.equal(planIdFor('agency', 'year'), 'agency_yearly');
  assert.equal(planIdFor('free', 'year'), null);
});

test('billing counts as configured with only a team product set', () => {
  assert.equal(billingConfigured({ DODO_API_KEY: 'k', DODO_PRODUCT_ID_AGENCY_YEARLY: 'p' }), true);
  assert.equal(billingConfigured({ DODO_PRODUCT_ID_AGENCY_YEARLY: 'p' }), false);
});

test('products map to plans', () => {
  assert.deepEqual(planForProduct('pdt_team_m', TEAM_ENV), { plan: 'team', interval: 'month' });
  assert.deepEqual(planForProduct('pdt_team_y', TEAM_ENV), { plan: 'team', interval: 'year' });
  assert.deepEqual(planForProduct('pdt_agency_m', TEAM_ENV), { plan: 'agency', interval: 'month' });
  assert.deepEqual(planForProduct('pdt_agency_y', TEAM_ENV), { plan: 'agency', interval: 'year' });
  assert.deepEqual(planForProduct('pdt_month', TEAM_ENV), { plan: 'pro', interval: 'month' });
});

test('a team checkout carries the workspace, bills the workspace customer and returns to the app in that workspace', () => {
  const user = { id: 'u1', email: 'a@b.co' };
  const body = checkoutBody(user, { dodo_customer_id: 'cus_personal' }, 'year', TEAM_ENV, { plan: 'agency', workspace: { id: 'w1', dodo_customer_id: 'cus_ws' } });
  assert.deepEqual(body.product_cart, [{ product_id: 'pdt_agency_y', quantity: 1 }]);
  assert.deepEqual(body.customer, { customer_id: 'cus_ws' }, 'not the buyer\'s personal customer');
  assert.deepEqual(body.metadata, { user_id: 'u1', plan_id: 'agency_yearly', plan: 'agency', interval: 'year', workspace_id: 'w1' });
  assert.equal(body.return_url, 'https://app.designlang.app/?welcome=agency&workspace=w1');
  const fresh = checkoutBody(user, null, 'month', TEAM_ENV, { plan: 'team', workspace: { id: 'w1' } });
  assert.deepEqual(fresh.customer, { email: 'a@b.co' });
});

test('team checkout needs a workspace, and pro cannot have one', () => {
  const user = { id: 'u1', email: 'a@b.co' };
  assert.throws(() => checkoutBody(user, null, 'month', TEAM_ENV, { plan: 'team' }), /workspace/);
  assert.throws(() => checkoutBody(user, null, 'month', TEAM_ENV, { plan: 'pro', workspace: { id: 'w1' } }), /personal/);
  assert.throws(() => checkoutBody(user, null, 'month', TEAM_ENV, { plan: 'enterprise', workspace: { id: 'w1' } }), /plan/);
  assert.throws(() => checkoutBody(user, null, 'month', ENV, { plan: 'team', workspace: { id: 'w1' } }), /team/);
});

test('the webhook sends a Team subscription to the workspace, not the person', () => {
  const change = subscriptionChangeFor({
    type: 'subscription.active',
    data: {
      product_id: 'pdt_team_y', subscription_id: 'sub_9', customer: { customer_id: 'cus_ws' },
      next_billing_date: '2027-11-11T00:00:00Z', metadata: { user_id: 'u1', workspace_id: 'w1' },
    },
  }, TEAM_ENV);
  assert.equal(change.target, 'workspace');
  assert.equal(change.id, 'w1');
  assert.equal(change.update.paid_plan, 'team');
  assert.equal(change.update.billing_interval, 'year');
  assert.equal(change.update.subscription_status, 'active');
  assert.equal(change.update.dodo_customer_id, 'cus_ws');
  assert.equal(profileUpdateFor({ type: 'subscription.active', data: { product_id: 'pdt_team_y', metadata: { user_id: 'u1', workspace_id: 'w1' } } }, TEAM_ENV), null);
});

test('agency, and a move between Team and Agency, follow the product', () => {
  const ev = (product_id, type = 'subscription.plan_changed') => ({ type, data: { product_id, metadata: { user_id: 'u1', workspace_id: 'w1' } } });
  assert.equal(subscriptionChangeFor(ev('pdt_agency_m'), TEAM_ENV).update.paid_plan, 'agency');
  assert.equal(subscriptionChangeFor(ev('pdt_team_m'), TEAM_ENV).update.paid_plan, 'team');
  assert.equal(subscriptionChangeFor(ev('pdt_agency_y', 'subscription.cancelled'), TEAM_ENV).update.subscription_status, 'cancelled');
  assert.equal(subscriptionChangeFor(ev('pdt_agency_y', 'subscription.expired'), TEAM_ENV).update.subscription_status, 'expired');
});

test('a Team event with no workspace is dropped, never credited to the buyer', () => {
  const noWorkspace = { type: 'subscription.active', data: { product_id: 'pdt_team_m', metadata: { user_id: 'u1' } } };
  assert.equal(subscriptionChangeFor(noWorkspace, TEAM_ENV), null);
  const byMeta = { type: 'subscription.active', data: { metadata: { user_id: 'u1', plan_id: 'agency_monthly' } } };
  assert.equal(subscriptionChangeFor(byMeta, TEAM_ENV), null);
});

test('a Pro event that names a workspace is dropped', () => {
  const ev = { type: 'subscription.active', data: { product_id: 'pdt_month', metadata: { user_id: 'u1', workspace_id: 'w1' } } };
  assert.equal(subscriptionChangeFor(ev, TEAM_ENV), null);
});

test('a status-only event for a workspace (no product) keeps its plan', () => {
  const ev = { type: 'subscription.on_hold', data: { metadata: { user_id: 'u1', workspace_id: 'w1' } } };
  const change = subscriptionChangeFor(ev, TEAM_ENV);
  assert.equal(change.target, 'workspace');
  assert.equal(change.update.subscription_status, 'on_hold');
  assert.equal(change.update.paid_plan, null);
});

test('Pro webhooks behave as before', () => {
  const change = subscriptionChangeFor({ type: 'subscription.active', data: { product_id: 'pdt_year', metadata: { user_id: 'u1' } } }, TEAM_ENV);
  assert.equal(change.target, 'profile');
  assert.equal(change.id, 'u1');
  assert.equal(change.update.paid_plan, 'pro');
  assert.equal(subscriptionChangeFor({ type: 'payment.succeeded', data: { metadata: { user_id: 'u1' } } }, TEAM_ENV), null);
});

test('the post-checkout success URL is the app overview with a one-time welcome', async () => {
  const { checkoutSuccessUrl, appUrl } = await import('./billing.js');
  assert.equal(checkoutSuccessUrl('pro', {}, {}), 'https://app.designlang.app/?welcome=pro');
  assert.equal(checkoutSuccessUrl('team', { workspaceId: 'w9' }, {}), 'https://app.designlang.app/?welcome=team&workspace=w9');
  assert.equal(checkoutSuccessUrl('pro', {}, { APP_URL: 'https://app.example.test/' }), 'https://app.example.test/?welcome=pro');
  assert.equal(appUrl({}), 'https://app.designlang.app');
  // The marketing SITE_URL no longer decides where a paid person lands.
  const body = checkoutBody({ id: 'u1', email: 'a@b.co' }, null, 'month', { ...ENV, SITE_URL: 'https://designlang.app' });
  assert.ok(body.return_url.startsWith('https://app.designlang.app/?welcome='));
  assert.equal(body.cancel_url, 'https://designlang.app/pricing');
});
