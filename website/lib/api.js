// The public site's API client. Browser reads go to the API server: one free
// read without an account, three more once signed in. When those are used the
// site points to the free CLI. There are no plans or prices here.
import { supabase } from './supabase-browser.js';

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

// Opens the sign-in dialog. Only 'sign_in' exists on the public site.
export function openPaywall(reason = 'sign_in') {
  if (typeof window === 'undefined' || reason !== 'sign_in') return;
  window.dispatchEvent(new CustomEvent(PAYWALL_EVENT, { detail: { code: 'sign_in' } }));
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
    return { error: `Sign in for 3 more free reads, or run it in your terminal: ${cli}` };
  }
  if (['subscribe', 'quota', 'pro_only', 'pro_required'].includes(code)) {
    return { error: `You’ve used your free browser reads. Every site is free in your terminal: ${cli}` };
  }
  return null;
}

export async function startCheckout() { return null; }
export async function openBillingPortal() { return null; }
