// Subscriptions through Dodo Payments (merchant of record, so no registered
// business is needed and Dodo handles GST and foreign sales tax).
//
// Env: DODO_API_KEY, DODO_PRODUCT_ID_MONTHLY and DODO_PRODUCT_ID_YEARLY (the two
// Pro products), DODO_WEBHOOK_SECRET (whsec_...), DODO_MODE ('live' or 'test',
// default test), SITE_URL.

import { createHmac, timingSafeEqual } from 'node:crypto';
import { adminClient } from './account.js';

const WEBHOOK_TOLERANCE_S = 5 * 60;

function dodoBase() {
  return process.env.DODO_MODE === 'live' ? 'https://live.dodopayments.com' : 'https://test.dodopayments.com';
}

function siteUrl() {
  return (process.env.SITE_URL || 'https://designlang.app').replace(/\/$/, '');
}

// Checkout ids sent as metadata, and what each one means.
export const PLAN_IDS = {
  pro_monthly: { plan: 'pro', interval: 'month' },
  pro_yearly: { plan: 'pro', interval: 'year' },
};

const INTERVAL_PLAN_ID = { month: 'pro_monthly', year: 'pro_yearly' };

export function isInterval(v) {
  return v === 'month' || v === 'year';
}

export function productIdFor(interval, env = process.env) {
  return (interval === 'year' ? env.DODO_PRODUCT_ID_YEARLY : env.DODO_PRODUCT_ID_MONTHLY) || null;
}

// Which plan a Dodo product id is, or null for one we don't sell.
export function planForProduct(productId, env = process.env) {
  if (!productId) return null;
  if (productId === env.DODO_PRODUCT_ID_MONTHLY) return PLAN_IDS.pro_monthly;
  if (productId === env.DODO_PRODUCT_ID_YEARLY) return PLAN_IDS.pro_yearly;
  return null;
}

export function billingConfigured() {
  return !!(process.env.DODO_API_KEY && (process.env.DODO_PRODUCT_ID_MONTHLY || process.env.DODO_PRODUCT_ID_YEARLY));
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

// The request body for a hosted checkout. user_id and the plan id ride along
// in the metadata so the webhook knows whose subscription it is and which plan.
export function checkoutBody(user, profile, interval = 'month', env = process.env) {
  if (!isInterval(interval)) throw new Error('unknown billing interval');
  const productId = productIdFor(interval, env);
  if (!productId) throw new Error(`no Dodo product configured for ${interval}ly billing`);
  const site = (env.SITE_URL || 'https://designlang.app').replace(/\/$/, '');
  const planId = INTERVAL_PLAN_ID[interval];
  return {
    product_cart: [{ product_id: productId, quantity: 1 }],
    customer: profile?.dodo_customer_id ? { customer_id: profile.dodo_customer_id } : { email: user.email },
    metadata: { user_id: user.id, plan_id: planId, plan: PLAN_IDS[planId].plan, interval },
    return_url: `${site}/account?checkout=done`,
    cancel_url: `${site}/pricing`,
  };
}

// A hosted checkout page for Pro, monthly or yearly.
export async function createCheckout(user, profile, interval = 'month') {
  const json = await dodo('/checkouts', { body: checkoutBody(user, profile, interval) });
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
export function profileUpdateFor(event, env = process.env) {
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

  // The product decides the plan; our own checkout metadata is the fallback.
  const sold = planForProduct(sub.product_id, env) || PLAN_IDS[sub.metadata?.plan_id] || null;

  return {
    userId,
    update: {
      paid_plan: sold?.plan || null,
      billing_interval: sold?.interval || null,
      subscription_status: status,
      subscription_id: sub.subscription_id || null,
      dodo_customer_id: sub.customer?.customer_id || null,
      current_period_end: sub.next_billing_date || null,
      updated_at: new Date().toISOString(),
    },
  };
}

// webhookId (the webhook-id header) makes a replayed delivery a no-op.
export async function applyWebhookEvent(event, webhookId) {
  const change = profileUpdateFor(event);
  if (!change) return false;
  const db = adminClient();
  if (webhookId) {
    const { data, error: seenError } = await db
      .from('webhook_events')
      .upsert({ id: webhookId }, { onConflict: 'id', ignoreDuplicates: true })
      .select('id');
    if (seenError) throw new Error(`webhook dedupe failed: ${seenError.message}`);
    if (!data?.length) return false; // already applied
  }
  const update = Object.fromEntries(Object.entries(change.update).filter(([, v]) => v !== null));
  const { error } = await db.from('profiles').update(update).eq('id', change.userId);
  if (error) {
    // Let Dodo's retry through.
    if (webhookId) await db.from('webhook_events').delete().eq('id', webhookId);
    throw new Error(`profile update failed: ${error.message}`);
  }
  return true;
}
