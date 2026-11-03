// GET /api/account/usage -> { plan, used, limit, resetsAt }
// Pro: credits spent this UTC month and when they reset. Free: lifetime runs
// spent (resetsAt is null). Read from the credit_status view.

import { getUser, adminClient } from '../../../../lib/account.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const user = await getUser(request);
  if (!user) return Response.json({ error: 'Sign in first.', code: 'sign_in' }, { status: 401 });

  const { data, error } = await adminClient().from('credit_status').select('*').eq('user_id', user.id).maybeSingle();
  if (error) {
    console.error('[account] usage failed', error.message);
    return Response.json({ error: 'Could not read your usage.' }, { status: 503 });
  }
  // No profile row yet: a fresh account that hasn't run anything.
  return Response.json({
    plan: data?.plan || 'free',
    used: data?.credits_used ?? 0,
    limit: data?.credits_limit ?? 3,
    resetsAt: data?.resets_at || null,
  });
}
