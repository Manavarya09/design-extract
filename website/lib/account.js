// Sign-in and paywall checks for the live tools (extract, motion, studio).
//
// The browser sends the Supabase access token as `Authorization: Bearer`. The
// server checks it with the service-role client and spends a run through the
// claim_credits() SQL function, which hands out the 3 free runs and otherwise
// spends from a Pro subscription's 200 monthly credits. Without Supabase configured (local dev) the
// gate is open; in production a missing config refuses live runs instead.

import { createClient } from '@supabase/supabase-js';
import { instrumentClient, supabaseClientOptions } from './ops/supabase-hooks.js';

let admin;

export function accountsConfigured() {
  return !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function adminClient() {
  if (!admin) {
    admin = instrumentClient(createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
      ...supabaseClientOptions(),
    }));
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

// What a claim_credits() result means. Returns { ok: true, billed, runId,
// used, limit } to go ahead, or { ok: false, status, code, error } to refuse.
// Anything that isn't a known success is refused, so a new return value from
// SQL can never be billed as a successful run by accident.
export function interpretClaim(data) {
  const billed = data?.billed;
  if (billed === 'free' || billed === 'paid') {
    if (data.run_id == null) return { ok: false, status: 503, code: 'accounts_unavailable', error: 'Could not check your plan. Try again in a minute.' };
    return { ok: true, billed, runId: data.run_id, used: data.used ?? null, limit: data.limit ?? null };
  }
  if (billed === 'quota') {
    return {
      ok: false, status: 402, code: 'quota',
      error: 'You have used this month\'s credits. They reset on the 1st (UTC), or run it free with npx designlang.',
    };
  }
  if (billed === 'forbidden') {
    return { ok: false, status: 403, code: 'forbidden', error: 'Your role in this workspace does not allow running sites.' };
  }
  if (billed === 'denied') {
    return {
      ok: false, status: 402, code: 'subscribe',
      error: 'You have used your free runs. Subscribe to keep using it on the website, or run it free with npx designlang.',
    };
  }
  return { ok: false, status: 503, code: 'accounts_unavailable', error: 'Could not check your plan. Try again in a minute.' };
}

// Spend credits for this request (one per page run by default). Returns
// { user, billed, runId, used, limit } when the run may go ahead, or a
// Response to send back (401 sign in, 402 subscribe or out of credits).
export async function claimLiveRun(request, tool, url, { units = 1, source = 'web', workspace = null } = {}) {
  if (!accountsConfigured()) {
    if (process.env.NODE_ENV === 'production') {
      return deny(503, 'accounts_unavailable', 'Live runs are unavailable right now. Try again soon.');
    }
    return { user: null, billed: 'dev', runId: null };
  }

  const user = await getUser(request);
  if (!user) return deny(401, 'sign_in', 'Sign in to run this on the website. Your first 3 runs are free.');

  const { data, error } = await adminClient().rpc('claim_credits', {
    p_user: user.id,
    p_tool: tool,
    p_url: String(url).slice(0, 2048),
    p_units: units,
    p_source: source,
    p_workspace: workspace,
  });
  if (error) {
    console.error('[account] claim_credits failed', error.message);
    return deny(503, 'accounts_unavailable', 'Could not check your plan. Try again in a minute.');
  }
  const result = interpretClaim(data);
  if (!result.ok) return deny(result.status, result.code, result.error);
  const { ok, ...claim } = result;
  return { user, ...claim };
}

// Undo a claim whose run never delivered a result, handing back exactly the
// credits that run took. Only call this before anything reached the user.
export async function releaseRun(claim) {
  if (!claim?.user || claim.runId == null) return;
  const { error } = await adminClient().rpc('release_credits', { p_run_id: claim.runId });
  if (error) console.error('[account] release_credits failed', error.message);
}
