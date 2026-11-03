// Sending the account emails (email-account.js) safely: look up the address,
// honour the user's preferences, send each once per period, and never throw.
//
// Used by the billing webhook (Pro started, payment failed, cancelled), the
// onboarding route (welcome) and the worker's daily job (credits, summary).

import { sendEmail, emailConfig } from './email.js';
import { EMAIL_PREF, mayEmail, prefsUnsubscribeUrl, unsubscribeHeadersFor } from './email-prefs.js';
import {
  renderWelcomeEmail, renderProStartedEmail, renderPaymentFailedEmail, renderCancelledEmail,
} from './email-account.js';

/**
 * Which email a Dodo event calls for, or null. Personal subscriptions only.
 *   -> { kind, period, render: ({ siteUrl }) => message }
 * `period` makes the email go out once: a subscription id for started and
 * cancelled, subscription + month for payment problems (a failed and an
 * on-hold event in one cycle are one email).
 */
export function billingEmailFor(event, change) {
  if (!change || change.target !== 'profile') return null;
  const u = change.update || {};
  const sub = u.subscription_id || event?.data?.subscription_id || 'sub';
  const month = String(event?.timestamp || event?.data?.created_at || new Date().toISOString()).slice(0, 7);
  switch (event?.type) {
    case 'subscription.active':
      return { kind: 'pro_started', period: sub, render: ({ siteUrl }) => renderProStartedEmail({ interval: u.billing_interval || 'month', renewsAt: u.current_period_end, siteUrl }) };
    case 'subscription.on_hold':
    case 'subscription.past_due':
    case 'subscription.failed':
      return { kind: 'payment_failed', period: `${sub}:${month}`, render: ({ siteUrl }) => renderPaymentFailedEmail({ siteUrl }) };
    case 'subscription.cancelled':
      return { kind: 'cancelled', period: sub, render: ({ siteUrl }) => renderCancelledEmail({ endsAt: u.current_period_end, siteUrl }) };
    default:
      return null;
  }
}

/**
 * Send one account email to a user. Never throws.
 *   { sent: true } | { sent: false, skipped: 'reason' } | { sent: false, error }
 * `render` gets { siteUrl, unsubscribeUrl } and returns { subject, html, text }.
 * `period` (optional) takes a once-only slot first and hands it back if the
 * send fails, so a retry later still goes out.
 */
export async function deliverAccountEmail({
  db, userId, kind, period, render, env = process.env, send = sendEmail, apiBase, log = console.log,
}) {
  let slot = false;
  try {
    const { siteUrl } = emailConfig(env);
    const { data: profile } = await db.from('profiles').select('email, email_prefs').eq('id', userId).maybeSingle();
    if (!profile?.email) return { sent: false, skipped: 'no_email' };
    if (!mayEmail(kind, profile.email_prefs)) return { sent: false, skipped: 'unsubscribed' };

    const pref = EMAIL_PREF[kind];
    let unsubscribeUrl;
    if (pref) {
      // Optional mail must carry a working unsubscribe link.
      if (!env.WORKER_HMAC_SECRET) return { sent: false, skipped: 'no_secret' };
      unsubscribeUrl = prefsUnsubscribeUrl(apiBase || env.API_PUBLIC_URL || siteUrl, userId, pref, env.WORKER_HMAC_SECRET);
    }

    if (period) {
      const { data: got, error } = await db.rpc('claim_email_slot', { p_user: userId, p_kind: kind, p_period: String(period) });
      if (error) return { sent: false, error: error.message };
      if (!got) return { sent: false, skipped: 'already_sent' };
      slot = true;
    }

    const msg = render({ siteUrl, unsubscribeUrl });
    const res = await send({ to: profile.email, ...msg, ...(unsubscribeUrl && { headers: unsubscribeHeadersFor(unsubscribeUrl) }) }, { env });
    if (res.sent || res.logged) return { sent: true, logged: !!res.logged };
    if (slot) await db.rpc('release_email_slot', { p_user: userId, p_kind: kind, p_period: String(period) });
    return { sent: false, error: res.error || 'not sent' };
  } catch (err) {
    log('[email] account email failed', kind, err?.message || err);
    if (slot) { try { await db.rpc('release_email_slot', { p_user: userId, p_kind: kind, p_period: String(period) }); } catch { /* retry next time */ } }
    return { sent: false, error: String(err?.message || err) };
  }
}

// The billing webhook's hook: email about a subscription event. Never throws.
export async function sendBillingEmail(db, event, change, opts = {}) {
  const mail = billingEmailFor(event, change);
  if (!mail) return null;
  return deliverAccountEmail({ db, userId: change.id, kind: mail.kind, period: mail.period, render: mail.render, ...opts });
}

// The welcome email, once per account.
export function sendWelcomeEmail(db, userId, opts = {}) {
  return deliverAccountEmail({ db, userId, kind: 'welcome', period: 'once', render: ({ siteUrl }) => renderWelcomeEmail({ siteUrl }), ...opts });
}
