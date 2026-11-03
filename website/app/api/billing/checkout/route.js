// POST /api/billing/checkout { interval: 'month' | 'year' } → { url } of a Dodo hosted checkout for the
// signed-in user.

import { getUser, adminClient } from '../../../../lib/account.js';
import { billingConfigured, createCheckout, isInterval, productIdFor } from '../../../../lib/billing.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request) {
  if (!billingConfigured()) return Response.json({ error: 'Payments are not set up yet.' }, { status: 503 });
  const body = await request.json().catch(() => ({}));
  const interval = body?.interval ?? 'month';
  if (!isInterval(interval)) return Response.json({ error: 'Pick monthly or yearly billing.' }, { status: 400 });
  if (!productIdFor(interval)) return Response.json({ error: 'That billing option is not available yet.' }, { status: 503 });
  const user = await getUser(request);
  if (!user) return Response.json({ error: 'Sign in first.', code: 'sign_in' }, { status: 401 });

  const { data: profile } = await adminClient().from('profiles').select('*').eq('id', user.id).maybeSingle();
  if (profile?.subscription_status === 'active') {
    return Response.json({ error: 'You already have an active subscription.' }, { status: 409 });
  }
  try {
    return Response.json({ url: await createCheckout(user, profile, interval) });
  } catch (err) {
    console.error('[billing] checkout failed', err.message);
    return Response.json({ error: 'Could not start checkout. Try again in a minute.' }, { status: 502 });
  }
}
