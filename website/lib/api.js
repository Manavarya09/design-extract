// Calls to the live tools. The static site on Cloudflare has no server, so
// it reaches the API server at NEXT_PUBLIC_API_BASE (api.designlang.app); the
// full Next build serves /api itself. Requests carry the Supabase token, and a
// 401/402 from the paywall opens the sign-in / subscribe / out-of-credits dialog.

import { STATIC_SITE } from './static-site.js';
import { supabase } from './supabase-browser.js';
import { paywallFor } from './paywall.js';

export const API_BASE = (process.env.NEXT_PUBLIC_API_BASE || '').replace(/\/$/, '');

// Whether live runs can work at all from this build.
export const LIVE_API = !STATIC_SITE || !!API_BASE;

export async function accessToken() {
  const sb = supabase();
  if (!sb) return null;
  const { data } = await sb.auth.getSession();
  return data?.session?.access_token || null;
}

export async function apiFetch(path, init = {}) {
  const token = await accessToken();
  const headers = new Headers(init.headers);
  if (token) headers.set('authorization', `Bearer ${token}`);
  return fetch(`${API_BASE}${path}`, { ...init, headers });
}

export const PAYWALL_EVENT = 'designlang:paywall';

// reason: sign_in | subscribe | quota | pro_only | seat_limit | limit (lib/paywall.js).
// feature picks the headline and "what you get" (monitors, deep, ...).
export function openPaywall(reason, feature) {
  window.dispatchEvent(new CustomEvent(PAYWALL_EVENT, { detail: { code: reason, feature } }));
}

function pathOf(url) {
  try { return new URL(url, 'http://x').pathname; } catch { return ''; }
}

// For a failed response: opens the dialog and returns the body when the
// paywall stopped the run, else null. Every 401 sign_in and 402 code opens it
// (lib/paywall.js maps the codes and the feature from the path).
export async function paywallFrom(res) {
  if (res.status !== 401 && res.status !== 402) return null;
  const body = await res.clone().json().catch(() => null);
  const hit = paywallFor({ status: res.status, code: body?.code, path: pathOf(res.url) });
  if (!hit) return null;
  openPaywall(hit.reason, hit.feature);
  return body;
}

// Redirect to Dodo's hosted checkout. Pro by default; { plan: 'team' | 'agency',
// workspaceId } buys a workspace plan.
export async function startCheckout(interval = 'month', { plan, workspaceId } = {}) {
  const res = await apiFetch('/api/billing/checkout', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ interval, ...(plan && { plan }), ...(workspaceId && { workspace_id: workspaceId }) }),
  });
  const body = await res.json().catch(() => null);
  if (res.ok && body?.url) {
    window.location.href = body.url;
    return null;
  }
  if (res.status === 401) openPaywall('sign_in');
  return body?.error || 'Could not start checkout.';
}

export async function openBillingPortal({ workspaceId } = {}) {
  const res = await apiFetch('/api/billing/portal', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(workspaceId ? { workspace_id: workspaceId } : {}),
  });
  const body = await res.json().catch(() => null);
  if (res.ok && body?.url) {
    window.location.href = body.url;
    return null;
  }
  return body?.error || 'Could not open billing.';
}
