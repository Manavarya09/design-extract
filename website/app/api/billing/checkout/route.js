// POST /api/billing/checkout → { url } of a Dodo hosted checkout for the
// signed-in user.

import { getUser, adminClient } from '../../../../lib/account.js';
import { billingConfigured, createCheckout } from '../../../../lib/billing.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request) {
  if (!billingConfigured()) return Response.json({ error: 'Payments are not set up yet.' }, { status: 503 });
  const user = await getUser(request);
  if (!user) return Response.json({ error: 'Sign in first.', code: 'sign_in' }, { status: 401 });

  const { data: profile } = await adminClient().from('profiles').select('*').eq('id', user.id).maybeSingle();
  if (profile?.subscription_status === 'active') {
    return Response.json({ error: 'You already have an active subscription.' }, { status: 409 });
  }
  try {
    return Response.json({ url: await createCheckout(user, profile) });
  } catch (err) {
    console.error('[billing] checkout failed', err.message);
    return Response.json({ error: 'Could not start checkout. Try again in a minute.' }, { status: 502 });
  }
}
