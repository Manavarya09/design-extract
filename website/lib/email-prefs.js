// Which account emails can be switched off, and the signed unsubscribe link.
//
// Transactional mail (welcome, billing, out of credits) has no switch. The two
// optional kinds do: the 80% credit heads-up and the monthly usage summary.
// Preferences live in profiles.email_prefs as { usage_summary: false, ... }.
// The link is an HMAC of the user id and the preference (WORKER_HMAC_SECRET),
// the same approach as the monitor alert links, so no sign-in is needed.

import { createHmac, timingSafeEqual } from 'node:crypto';

export const PREFS = {
  usage_summary: 'Monthly usage summary',
  credit_warning: 'Heads-up at 80% of credits',
};

// email kind -> the preference that switches it off, or null for transactional.
export const EMAIL_PREF = {
  welcome: null,
  pro_started: null,
  payment_failed: null,
  cancelled: null,
  credits_100: null,
  credits_80: 'credit_warning',
  usage_summary: 'usage_summary',
};

export function isPref(p) {
  return Object.hasOwn(PREFS, p);
}

// Whether this kind may be sent to someone with these preferences.
export function mayEmail(kind, prefs) {
  const pref = EMAIL_PREF[kind];
  if (!pref) return true;
  return prefs?.[pref] !== false;
}

// A clean prefs object: only known keys, only booleans.
export function normalizePrefs(raw) {
  const out = {};
  for (const k of Object.keys(PREFS)) if (typeof raw?.[k] === 'boolean') out[k] = raw[k];
  return out;
}

function sign(secret, userId, pref) {
  return createHmac('sha256', secret).update(`prefs:${userId}:${pref}`).digest('base64url');
}

export function prefsToken(userId, pref, secret) {
  if (!secret) throw new Error('WORKER_HMAC_SECRET is not set');
  return sign(secret, userId, pref);
}

export function verifyPrefsToken(userId, pref, token, secret) {
  if (!secret || !userId || !isPref(pref) || !token) return false;
  const a = Buffer.from(sign(secret, userId, pref));
  const b = Buffer.from(String(token));
  return a.length === b.length && timingSafeEqual(a, b);
}

// The one-click link, served by the API origin.
export function prefsUnsubscribeUrl(apiBase, userId, pref, secret) {
  const base = String(apiBase || 'https://api.designlang.app').replace(/\/$/, '');
  return `${base}/api/account/email-prefs/unsubscribe?u=${encodeURIComponent(userId)}&p=${encodeURIComponent(pref)}&t=${prefsToken(userId, pref, secret)}`;
}

// RFC 8058 one-click headers, for optional mail only.
export function unsubscribeHeadersFor(url) {
  if (!url) return undefined;
  return { 'List-Unsubscribe': `<${url}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' };
}
