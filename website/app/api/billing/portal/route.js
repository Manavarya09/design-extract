// POST /api/billing/portal → { url } of the Dodo customer portal, where the
// signed-in user can change their card or cancel.

import { getUser, adminClient } from '../../../../lib/account.js';
import { billingConfigured, createPortalLink } from '../../../../lib/billing.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request) {
  if (!billingConfigured()) return Response.json({ error: 'Payments are not set up yet.' }, { status: 503 });
  const user = await getUser(request);
  if (!user) return Response.json({ error: 'Sign in first.', code: 'sign_in' }, { status: 401 });

  const { data: profile } = await adminClient().from('profiles').select('dodo_customer_id').eq('id', user.id).maybeSingle();
  if (!profile?.dodo_customer_id) return Response.json({ error: 'No subscription on this account yet.' }, { status: 404 });
  try {
    return Response.json({ url: await createPortalLink(profile.dodo_customer_id) });
  } catch (err) {
    console.error('[billing] portal failed', err.message);
    return Response.json({ error: 'Could not open billing. Try again in a minute.' }, { status: 502 });
  }
}
