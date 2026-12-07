// Google sign-in through Google Identity Services (GIS): Google's own button
// hands the page an ID token, and Supabase turns that into a session
// (auth.signInWithIdToken). Google's consent screen then names this site, not
// the Supabase project.
//
// Used only when the site is built with NEXT_PUBLIC_GOOGLE_CLIENT_ID (a public
// value). Without it Google sign-in goes through Supabase's hosted OAuth, as
// before.

import { oauthRedirect } from './app-routes.js';

export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';
export const GIS_SRC = 'https://accounts.google.com/gsi/client';

// How long to wait for Google's script before using the fallback button.
const LOAD_TIMEOUT_MS = 6000;

// GIS draws its button at a fixed pixel width, 400 at most.
export const BUTTON_MAX_WIDTH = 400;
export const BUTTON_MIN_WIDTH = 200;

export async function sha256Hex(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// A nonce is good for one sign-in. Google gets the SHA-256 hex of it and puts
// that in the ID token; Supabase gets the raw value and hashes it to compare.
export async function makeNonce() {
  const raw = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));
  return { raw, hashed: await sha256Hex(raw) };
}

// The width to ask GIS for, given the room the dialog has.
export function buttonWidth(available) {
  const n = Math.floor(Number(available));
  if (!Number.isFinite(n) || n <= 0) return BUTTON_MAX_WIDTH;
  return Math.min(BUTTON_MAX_WIDTH, Math.max(BUTTON_MIN_WIDTH, n));
}

// Google's button theme for the site's appearance: black in the dark look,
// white with an outline in the light one.
export function buttonTheme(appearance) {
  return appearance === 'light' ? 'outline' : 'filled_black';
}

// Where to go once the session exists. The same place the OAuth redirect would
// have landed (oauthRedirect); when that is the page already open there is
// nothing to load, so the caller closes the dialog and the page reacts to the
// new session.
export function afterSignIn(href, { stay = false } = {}) {
  const target = oauthRedirect(href, { stay });
  let here; let there;
  try { here = new URL(href); there = new URL(target); } catch { return { action: 'go', url: target }; }
  const same = here.origin === there.origin && here.pathname === there.pathname && here.search === there.search;
  return same ? { action: 'stay', url: target } : { action: 'go', url: target };
}

let loading;

// Adds Google's script to the page once and resolves with google.accounts.id.
// Rejects when the script is blocked, the network is down or it takes too
// long; the next call tries again.
export function loadGoogleIdentity() {
  if (typeof window === 'undefined') return Promise.reject(new Error('no window'));
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const fail = (why) => { clearTimeout(timer); script.remove(); loading = undefined; reject(new Error(why)); };
    const timer = setTimeout(() => fail('timed out'), LOAD_TIMEOUT_MS);
    script.src = GIS_SRC;
    script.async = true;
    script.onload = () => {
      const id = window.google?.accounts?.id;
      if (!id) { fail('not available'); return; }
      clearTimeout(timer);
      resolve(id);
    };
    script.onerror = () => fail('failed to load');
    document.head.appendChild(script);
  });
  return loading;
}
