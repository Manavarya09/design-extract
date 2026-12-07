// Shared by the /api/awards routes: who is asking, and which store to use.
//
// With Supabase configured the caller must be signed in and claims live in
// Postgres. Without it, local development gets one fixed user and an
// in-memory store so the claim flow can be exercised; production refuses.

import { accountsConfigured, adminClient, getUser } from '../account.js';
import { supabaseStore, memoryStore } from './claim-store.js';
import { ClaimError } from './claims.js';

const DEV_USER = { id: '00000000-0000-4000-8000-00000000dev0', email: 'dev@localhost' };

export const devMode = () => !accountsConfigured() && process.env.NODE_ENV !== 'production';

export function fail(status, code, error) {
  return Response.json({ error, code }, { status, headers: { 'cache-control': 'no-store' } });
}

// The store alone, for public reads (badge, certificate, state). Null when
// there is nowhere to read claims from; callers then treat every site as public.
export function claimStore() {
  if (accountsConfigured()) return supabaseStore(adminClient());
  // Kept on globalThis: the dev server builds each route on its own, and they must share one store.
  if (devMode()) return (globalThis.__awardsDevStore ||= memoryStore());
  return null;
}

// -> { user, store, deps } or a Response to send back.
export async function ownerContext(request) {
  if (devMode()) {
    // Local only: AWARDS_DEV_VERIFY_HOST names one host whose check passes
    // without the network, so the owner's panel can be seen in development.
    const pass = process.env.AWARDS_DEV_VERIFY_HOST;
    const deps = pass ? { verify: async (host) => (host === pass ? { ok: true, via: 'meta' } : { ok: false }) } : {};
    return { user: DEV_USER, store: claimStore(), deps };
  }
  if (!accountsConfigured()) return fail(503, 'accounts_unavailable', 'Claims are unavailable right now. Try again soon.');
  const user = await getUser(request);
  if (!user) return fail(401, 'sign_in', 'Sign in to claim a site.');
  return { user, store: claimStore(), deps: {} };
}

// Run a claims call and turn its errors into the API's { error, code } shape.
export async function answer(fn) {
  try {
    return Response.json(await fn(), { headers: { 'cache-control': 'no-store' } });
  } catch (e) {
    if (e instanceof ClaimError) return fail(e.status, e.code, e.message);
    console.error('[awards] request failed', e?.message);
    return fail(503, 'unavailable', 'Something went wrong on our side. Try again in a minute.');
  }
}
