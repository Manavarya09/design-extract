// The public site has no API: every read runs in the free CLI. These keep the
// same exports as the full app so shared components build unchanged.

export const API_BASE = '';
export const LIVE_API = false;

export async function accessToken() { return null; }

export async function apiFetch(path, init = {}) {
  return fetch(path, init);
}

export const PAYWALL_EVENT = 'designlang:paywall';
export function openPaywall() {}
export async function paywallFrom() { return null; }
export async function startCheckout() { return null; }
export async function openBillingPortal() { return null; }
