// Shared by the Competitor Watch routes: who is calling, and how a failure
// becomes an HTTP answer.

import { accountsConfigured, adminClient, getUser } from '../account.js';
import { mapCompeteError } from './input.js';

export function fail({ status, code, error }) {
  return Response.json({ error, code }, { status, headers: { 'cache-control': 'no-store' } });
}

export function ok(body, status = 200) {
  return Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
}

// { user, db } for a signed-in caller, or a Response to send back.
export async function requireUser(request) {
  if (!accountsConfigured()) return fail({ status: 503, code: 'accounts_unavailable', error: 'Competitor Watch is unavailable right now. Try again soon.' });
  const user = await getUser(request);
  if (!user) return fail({ status: 401, code: 'sign_in', error: 'Sign in to use Competitor Watch.' });
  return { user, db: adminClient() };
}

export function dbFailure(err, what) {
  const mapped = mapCompeteError(err);
  if (mapped.status >= 500) console.error(`[compete] ${what} failed`, err?.message);
  return fail(mapped);
}
