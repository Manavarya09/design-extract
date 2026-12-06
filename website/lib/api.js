// The public site's API client. Browser reads go to the API server: one free
// read without an account, FREE_RUNS more once signed in. When those are used the
// site points to the free CLI. Checkout starts here; everything else paid
// lives in the app (app.designlang.app).
import { supabase } from './supabase-browser.js';
import { FREE_RUNS } from './plan.js';

export const API_BASE = (process.env.NEXT_PUBLIC_API_BASE || '').replace(/\/$/, '');
export const LIVE_API = !!API_BASE;

export async function accessToken() {
  const sb = supabase();
  if (!sb) return null;
  const { data } = await sb.auth.getSession();
  return data?.session?.access_token || null;
}

export async function apiFetch(path, init = {}) {
  const token = await accessToken();
  const headers = new Headers(init.headers || {});
  if (token) headers.set('authorization', `Bearer ${token}`);
  return fetch(`${API_BASE}${path}`, { ...init, headers });
}

export const PAYWALL_EVENT = 'designlang:paywall';

// Why the public site's sign-in dialog was opened: 'sign_in' (more free
// reads), 'subscribe' (to buy a plan), 'claim' (the founding offer) or 'prompt'
// (to copy a library brief). The last three return to the same page after
// sign-in so the person carries on where they were.
export const SIGN_IN_REASONS = Object.freeze(['sign_in', 'subscribe', 'claim', 'prompt']);

// Opens the sign-in dialog. Other reasons (the app's walls) do nothing here.
export function openPaywall(reason = 'sign_in', { plan } = {}) {
  if (typeof window === 'undefined' || !SIGN_IN_REASONS.includes(reason)) return;
  window.dispatchEvent(new CustomEvent(PAYWALL_EVENT, { detail: { code: reason, ...(plan && { plan }) } }));
}

const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return 'stripe.com'; } };

// For a refused read: open sign-in when that unlocks more reads, and return a
// short message for the reader. Null when the answer is not about access.
export async function paywallFrom(res, url = '') {
  if (![401, 402, 403, 429].includes(res.status)) return null;
  let body = null;
  try { body = await res.clone().json(); } catch { /* not JSON */ }
  const code = body?.code;
  const cli = `npx designlang ${hostOf(url)}`;
  if (code === 'anon_limit' || code === 'sign_in') {
    openPaywall('sign_in');
    return { error: `Sign in for ${FREE_RUNS} more free reads, or run it in your terminal: ${cli}` };
  }
  if (['subscribe', 'quota', 'pro_only', 'pro_required'].includes(code)) {
    return { error: `You’ve used your free browser reads. Every site is free in your terminal: ${cli}` };
  }
  return null;
}

// A Dodo hosted checkout for a plan; returns an error message, or navigates.
export async function startCheckout(interval = 'month', { plan, workspaceId, founding } = {}) {
  if (!API_BASE) return 'Checkout is not available in this build.';
  const res = await apiFetch('/api/billing/checkout', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ interval, ...(plan && { plan }), ...(workspaceId && { workspace_id: workspaceId }), ...(founding && { founding: true }) }),
  });
  const body = await res.json().catch(() => null);
  if (res.ok && body?.url) {
    window.location.href = body.url;
    return null;
  }
  if (res.status === 401) openPaywall('sign_in');
  return body?.error || 'Could not start checkout.';
}
export async function openBillingPortal() { return null; }
