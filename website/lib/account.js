// Sign-in and paywall checks for the live tools (extract, motion, studio).
//
// The browser sends the Supabase access token as `Authorization: Bearer`. The
// server checks it with the service-role client and spends a run through the
// claim_run() SQL function, which hands out the one free run and otherwise
// requires an active subscription. Without Supabase configured (local dev) the
// gate is open; in production a missing config refuses live runs instead.

import { createClient } from '@supabase/supabase-js';

let admin;

export function accountsConfigured() {
  return !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function adminClient() {
  if (!admin) {
    admin = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return admin;
}

function bearer(request) {
  const h = request.headers.get('authorization') || '';
  const m = h.match(/^Bearer\s+(.+)$/i);
  return m ? m[1].trim() : null;
}

// The signed-in user for this request, or null.
export async function getUser(request) {
  const token = bearer(request);
  if (!token || !accountsConfigured()) return null;
  try {
    const { data, error } = await adminClient().auth.getUser(token);
    if (error) return null;
    return data?.user || null;
  } catch {
    return null;
  }
}

function deny(status, code, error) {
  return Response.json({ error, code }, { status });
}

// Spend one live run for this request. Returns { user, billed } when the run
// may go ahead, or a Response to send back (401 sign in, 402 subscribe).
export async function claimLiveRun(request, tool, url) {
  if (!accountsConfigured()) {
    if (process.env.NODE_ENV === 'production') {
      return deny(503, 'accounts_unavailable', 'Live runs are unavailable right now. Try again soon.');
    }
    return { user: null, billed: 'dev' };
  }

  const user = await getUser(request);
  if (!user) return deny(401, 'sign_in', 'Sign in to run this on the website. Your first run is free.');

  const { data, error } = await adminClient().rpc('claim_run', {
    p_user: user.id,
    p_tool: tool,
    p_url: String(url).slice(0, 2048),
  });
  if (error) {
    console.error('[account] claim_run failed', error.message);
    return deny(503, 'accounts_unavailable', 'Could not check your plan. Try again in a minute.');
  }
  if (data === 'denied') {
    return deny(402, 'subscribe', 'You have used your free run. Subscribe to keep using it on the website, or run it free with npx designlang.');
  }
  return { user, billed: data };
}

// Undo a claim whose run never delivered a result, giving back the free run
// if that's what it used. Only call this before anything reached the user.
export async function releaseRun(claim) {
  if (!claim?.user || (claim.billed !== 'free' && claim.billed !== 'paid')) return;
  const { error } = await adminClient().rpc('release_run', { p_user: claim.user.id, p_billed: claim.billed });
  if (error) console.error('[account] release_run failed', error.message);
}
