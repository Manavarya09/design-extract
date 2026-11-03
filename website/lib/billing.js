// Subscriptions through Dodo Payments (merchant of record, so no registered
// business is needed and Dodo handles GST and foreign sales tax).
//
// Env: DODO_API_KEY, DODO_PRODUCT_ID (the monthly plan), DODO_WEBHOOK_SECRET
// (whsec_...), DODO_MODE ('live' or 'test', default test), SITE_URL.

import { createHmac, timingSafeEqual } from 'node:crypto';
import { adminClient } from './account.js';

const WEBHOOK_TOLERANCE_S = 5 * 60;

function dodoBase() {
  return process.env.DODO_MODE === 'live' ? 'https://live.dodopayments.com' : 'https://test.dodopayments.com';
}

function siteUrl() {
  return (process.env.SITE_URL || 'https://designlang.app').replace(/\/$/, '');
}

export function billingConfigured() {
  return !!(process.env.DODO_API_KEY && process.env.DODO_PRODUCT_ID);
}

async function dodo(path, { method = 'POST', body } = {}) {
  const res = await fetch(`${dodoBase()}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.DODO_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(`Dodo ${method} ${path} → ${res.status} ${JSON.stringify(json)?.slice(0, 300)}`);
  return json;
}

// A hosted checkout page for the monthly plan. user_id rides along in the
// metadata so the webhook knows whose subscription it is.
export async function createCheckout(user, profile) {
  const body = {
    product_cart: [{ product_id: process.env.DODO_PRODUCT_ID, quantity: 1 }],
    customer: profile?.dodo_customer_id ? { customer_id: profile.dodo_customer_id } : { email: user.email },
    metadata: { user_id: user.id },
    return_url: `${siteUrl()}/account?checkout=done`,
    cancel_url: `${siteUrl()}/pricing`,
  };
  const json = await dodo('/checkouts', { body });
  return json.checkout_url;
}

// The Dodo customer portal, where people change their card or cancel.
export async function createPortalLink(customerId) {
  const json = await dodo(
    `/customers/${encodeURIComponent(customerId)}/customer-portal/session?return_url=${encodeURIComponent(`${siteUrl()}/account`)}`
  );
  return json.link;
}

// Standard Webhooks: HMAC-SHA256 over "{id}.{timestamp}.{body}" with the
// base64-decoded secret; the header holds space-separated "v1,<sig>" entries.
export function verifyWebhook(headers, rawBody, secret = process.env.DODO_WEBHOOK_SECRET, now = Date.now()) {
  const id = headers.get('webhook-id');
  const ts = headers.get('webhook-timestamp');
  const sigHeader = headers.get('webhook-signature');
  if (!secret || !id || !ts || !sigHeader) return false;
  if (Math.abs(now / 1000 - Number(ts)) > WEBHOOK_TOLERANCE_S) return false;

  const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64');
  const expected = createHmac('sha256', key).update(`${id}.${ts}.${rawBody}`).digest();
  return sigHeader.split(' ').some((entry) => {
    const [version, sig] = entry.split(',');
    if (version !== 'v1' || !sig) return false;
    const given = Buffer.from(sig, 'base64');
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}

// What a subscription event means for the profile row, or null to ignore it.
export function profileUpdateFor(event) {
  if (!event?.type?.startsWith('subscription.')) return null;
  const sub = event.data || {};
  const userId = sub.metadata?.user_id;
  if (!userId) return null;

  const status = {
    'subscription.active': 'active',
    'subscription.renewed': 'active',
    'subscription.unpaused': 'active',
    'subscription.plan_changed': 'active',
    'subscription.on_hold': 'on_hold',
    'subscription.past_due': 'on_hold',
    'subscription.paused': 'on_hold',
    'subscription.cancelled': 'cancelled',
    'subscription.failed': 'failed',
    'subscription.expired': 'expired',
  }[event.type] || (event.type === 'subscription.updated' ? sub.status : null);
  if (!status) return null;

  return {
    userId,
    update: {
      subscription_status: status,
      subscription_id: sub.subscription_id || null,
      dodo_customer_id: sub.customer?.customer_id || null,
      current_period_end: sub.next_billing_date || null,
      updated_at: new Date().toISOString(),
    },
  };
}

export async function applyWebhookEvent(event) {
  const change = profileUpdateFor(event);
  if (!change) return false;
  const update = Object.fromEntries(Object.entries(change.update).filter(([, v]) => v !== null));
  const { error } = await adminClient().from('profiles').update(update).eq('id', change.userId);
  if (error) throw new Error(`profile update failed: ${error.message}`);
  return true;
}
