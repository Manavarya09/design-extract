import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { verifyWebhook, profileUpdateFor } from './billing.js';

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
