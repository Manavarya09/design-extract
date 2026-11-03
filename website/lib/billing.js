// Subscriptions through Dodo Payments (merchant of record, so no registered
// business is needed and Dodo handles GST and foreign sales tax).
//
// Env: DODO_API_KEY, DODO_WEBHOOK_SECRET (whsec_...), DODO_MODE ('live' or
// 'test', default test), SITE_URL, APP_URL (the product, default
// https://app.designlang.app: checkout and the portal return there), and one product id per plan and interval:
//   DODO_PRODUCT_ID_MONTHLY / DODO_PRODUCT_ID_YEARLY                (Pro)
//   DODO_PRODUCT_ID_TEAM_MONTHLY / DODO_PRODUCT_ID_TEAM_YEARLY      (Team)
//   DODO_PRODUCT_ID_AGENCY_MONTHLY / DODO_PRODUCT_ID_AGENCY_YEARLY  (Agency)
//
// Pro is bought by a person and lands on their profile. Team and Agency are
// bought for a workspace (the checkout carries its id) and land on that
// workspace row, where the seats and the pooled credits come from.

import { createHmac, timingSafeEqual } from 'node:crypto';
import { adminClient } from './account.js';
import { sendBillingEmail } from './lifecycle-email.js';
import { guardedFetch } from './ops/breaker.js';

const WEBHOOK_TOLERANCE_S = 5 * 60;

function dodoBase() {
  return process.env.DODO_MODE === 'live' ? 'https://live.dodopayments.com' : 'https://test.dodopayments.com';
}

function siteUrl(env = process.env) {
  return (env.SITE_URL || 'https://designlang.app').replace(/\/$/, '');
}

export function appUrl(env = process.env) {
  return (env.APP_URL || 'https://app.designlang.app').replace(/\/$/, '');
}

// Where Dodo sends people after they pay: the app's overview, which shows a
// one-time welcome for the plan (app/dashboard/WelcomePanel.js). A workspace
// plan also names the workspace, so the app opens in it.
export function checkoutSuccessUrl(plan = 'pro', { workspaceId = null } = {}, env = process.env) {
  const q = new URLSearchParams({ welcome: plan });
  if (workspaceId) q.set('workspace', workspaceId);
  return `${appUrl(env)}/?${q}`;
}

// Checkout ids sent as metadata, and what each one means.
export const PLAN_IDS = {
  pro_monthly: { plan: 'pro', interval: 'month' },
  pro_yearly: { plan: 'pro', interval: 'year' },
  team_monthly: { plan: 'team', interval: 'month' },
  team_yearly: { plan: 'team', interval: 'year' },
  agency_monthly: { plan: 'agency', interval: 'month' },
  agency_yearly: { plan: 'agency', interval: 'year' },
};

// The env var holding each plan id's Dodo product.
export const PRODUCT_ENV = {
  pro_monthly: 'DODO_PRODUCT_ID_MONTHLY',
  pro_yearly: 'DODO_PRODUCT_ID_YEARLY',
  team_monthly: 'DODO_PRODUCT_ID_TEAM_MONTHLY',
  team_yearly: 'DODO_PRODUCT_ID_TEAM_YEARLY',
  agency_monthly: 'DODO_PRODUCT_ID_AGENCY_MONTHLY',
  agency_yearly: 'DODO_PRODUCT_ID_AGENCY_YEARLY',
};

export const WORKSPACE_PLANS = ['team', 'agency'];

export function isInterval(v) {
  return v === 'month' || v === 'year';
}

export function isWorkspacePlan(plan) {
  return WORKSPACE_PLANS.includes(plan);
}

export function isSellablePlan(plan) {
  return plan === 'pro' || isWorkspacePlan(plan);
}

// 'team' + 'year' -> 'team_yearly'; null for anything we don't sell.
export function planIdFor(plan, interval) {
  if (!isSellablePlan(plan) || !isInterval(interval)) return null;
  return `${plan}_${interval === 'year' ? 'yearly' : 'monthly'}`;
}

export function productIdFor(interval, env = process.env, plan = 'pro') {
  const id = planIdFor(plan, interval);
  return (id && env[PRODUCT_ENV[id]]) || null;
}

// Which plan a Dodo product id is, or null for one we don't sell.
export function planForProduct(productId, env = process.env) {
  if (!productId) return null;
  for (const [id, name] of Object.entries(PRODUCT_ENV)) {
    if (env[name] && env[name] === productId) return PLAN_IDS[id];
  }
  return null;
}

export function billingConfigured(env = process.env) {
  return !!(env.DODO_API_KEY && Object.values(PRODUCT_ENV).some((name) => env[name]));
}

async function dodo(path, { method = 'POST', body } = {}) {
  const res = await guardedFetch('dodo')(`${dodoBase()}${path}`, {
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
// For Team and Agency, `workspace` ({ id, dodo_customer_id }) says what is
// being bought; its id is carried too, and the customer is the workspace's.
export function checkoutBody(user, profile, interval = 'month', env = process.env, { plan = 'pro', workspace = null } = {}) {
  if (!isInterval(interval)) throw new Error('unknown billing interval');
  if (!isSellablePlan(plan)) throw new Error('unknown plan');
  if (isWorkspacePlan(plan) && !workspace?.id) throw new Error('Team and Agency are bought for a workspace');
  if (plan === 'pro' && workspace) throw new Error('Pro is a personal plan');
  const productId = productIdFor(interval, env, plan);
  if (!productId) throw new Error(`no Dodo product configured for ${plan} ${interval}ly billing`);
  const site = siteUrl(env);
  const planId = planIdFor(plan, interval);
  const owner = workspace || profile;
  return {
    product_cart: [{ product_id: productId, quantity: 1 }],
    customer: owner?.dodo_customer_id ? { customer_id: owner.dodo_customer_id } : { email: user.email },
    metadata: {
      user_id: user.id,
      plan_id: planId,
      plan: PLAN_IDS[planId].plan,
      interval,
      ...(workspace && { workspace_id: workspace.id }),
    },
    return_url: checkoutSuccessUrl(plan, { workspaceId: workspace?.id || null }, env),
    cancel_url: `${site}/pricing`,
  };
}

// A hosted checkout page, monthly or yearly, for Pro or a workspace plan.
export async function createCheckout(user, profile, interval = 'month', opts = {}) {
  const json = await dodo('/checkouts', { body: checkoutBody(user, profile, interval, process.env, opts) });
  return json.checkout_url;
}

// The Dodo customer portal, where people change their card or cancel.
export async function createPortalLink(customerId, returnPath = '/account') {
  const json = await dodo(
    `/customers/${encodeURIComponent(customerId)}/customer-portal/session?return_url=${encodeURIComponent(`${appUrl()}${returnPath}`)}`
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

const EVENT_STATUS = {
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
};

// What a subscription event changes, or null to ignore it:
//   { target: 'profile' | 'workspace', id, update }
// The product decides the plan (our checkout metadata is the fallback). Team
// and Agency go to the workspace named in the metadata; an event for one of
// them with no workspace is dropped rather than credited to a person, and a
// Pro event that names a workspace is dropped too.
export function subscriptionChangeFor(event, env = process.env) {
  if (!event?.type?.startsWith('subscription.')) return null;
  const sub = event.data || {};
  const userId = sub.metadata?.user_id;
  const workspaceId = sub.metadata?.workspace_id || null;
  if (!userId && !workspaceId) return null;

  const status = EVENT_STATUS[event.type] || (event.type === 'subscription.updated' ? sub.status : null);
  if (!status) return null;

  const sold = planForProduct(sub.product_id, env) || PLAN_IDS[sub.metadata?.plan_id] || null;
  const forWorkspace = sold ? isWorkspacePlan(sold.plan) : !!workspaceId;
  if (sold?.plan === 'pro' && workspaceId) return null;
  if (forWorkspace && !workspaceId) return null;
  if (!forWorkspace && !userId) return null;

  return {
    target: forWorkspace ? 'workspace' : 'profile',
    id: forWorkspace ? workspaceId : userId,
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

// The personal-subscription view of the above: what the event means for a
// profile row, or null (including for workspace subscriptions).
export function profileUpdateFor(event, env = process.env) {
  const change = subscriptionChangeFor(event, env);
  return change?.target === 'profile' ? { userId: change.id, update: change.update } : null;
}

// webhookId (the webhook-id header) makes a replayed delivery a no-op.
export async function applyWebhookEvent(event, webhookId) {
  const change = subscriptionChangeFor(event);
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
  let query = db.from(change.target === 'workspace' ? 'workspaces' : 'profiles').update(update).eq('id', change.id);
  // Only team workspaces carry a subscription.
  if (change.target === 'workspace') query = query.eq('kind', 'team');
  const { data: rows, error } = await query.select('id');
  if (error) {
    // Let Dodo's retry through.
    if (webhookId) await db.from('webhook_events').delete().eq('id', webhookId);
    throw new Error(`${change.target} update failed: ${error.message}`);
  }
  if (change.target === 'workspace' && !rows?.length) {
    console.error('[billing] subscription event for a workspace that does not exist', change.id);
    return false;
  }
  await sendBillingEmail(db, event, change); // never throws; a mail problem must not fail the webhook
  return true;
}
