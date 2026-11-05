// The browser's Supabase client, for sign-in and reading your own profile and
// run history. Null when the site is built without Supabase keys.
//
// On designlang.app and app.designlang.app the session lives in a cookie for
// .designlang.app (lib/session-storage.js), so one sign-in covers both hosts;
// on localhost it stays in localStorage. Signing in on designlang.app lands on
// the app's dashboard (oauthRedirect), except on /pricing or with { stay }
// (signing in to subscribe or claim), which come back to the same page.

import { createClient } from '@supabase/supabase-js';
import { browserAuthStorage } from './session-storage.js';
import { oauthRedirect } from './app-routes.js';

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

let client;

export function supabase() {
  if (!URL || !ANON_KEY || typeof window === 'undefined') return null;
  if (!client) {
    const storage = browserAuthStorage();
    client = createClient(URL, ANON_KEY, {
      auth: {
        persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce',
        ...(storage && { storage }),
      },
    });
  }
  return client;
}

export async function signIn(provider, { stay = false } = {}) {
  const sb = supabase();
  if (!sb) return;
  await sb.auth.signInWithOAuth({ provider, options: { redirectTo: oauthRedirect(window.location.href, { stay }) } });
}

export async function signOut() {
  await supabase()?.auth.signOut();
}
