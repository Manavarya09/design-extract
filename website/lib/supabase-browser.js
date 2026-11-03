// The browser's Supabase client, for sign-in and reading your own profile and
// run history. Null when the site is built without Supabase keys.

import { createClient } from '@supabase/supabase-js';

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

let client;

export function supabase() {
  if (!URL || !ANON_KEY || typeof window === 'undefined') return null;
  if (!client) {
    client = createClient(URL, ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' },
    });
  }
  return client;
}

export async function signIn(provider) {
  const sb = supabase();
  if (!sb) return;
  await sb.auth.signInWithOAuth({ provider, options: { redirectTo: window.location.href } });
}

export async function signOut() {
  await supabase()?.auth.signOut();
}
