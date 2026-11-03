// POST /api/billing/checkout { interval: 'month' | 'year', plan?: 'pro' | 'team' | 'agency', workspace_id? }
//   → { url } of a Dodo hosted checkout.
// Pro (the default) is bought for yourself. Team and Agency are bought for a
// team workspace and need its id; only the workspace owner can buy.

import { getUser, adminClient } from '../../../../lib/account.js';
import { billingConfigured, createCheckout, isInterval, isSellablePlan, isWorkspacePlan, productIdFor } from '../../../../lib/billing.js';
import { can } from '../../../../lib/workspace/permissions.js';
import { workspaceRole } from '../../../../lib/workspace/access.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request) {
  if (!billingConfigured()) return Response.json({ error: 'Payments are not set up yet.' }, { status: 503 });
  const body = await request.json().catch(() => ({}));
  const interval = body?.interval ?? 'month';
  const plan = body?.plan ?? 'pro';
  if (!isInterval(interval)) return Response.json({ error: 'Pick monthly or yearly billing.' }, { status: 400 });
  if (!isSellablePlan(plan)) return Response.json({ error: 'Pick Pro, Team or Agency.' }, { status: 400 });
  if (!productIdFor(interval, process.env, plan)) return Response.json({ error: 'That billing option is not available yet.' }, { status: 503 });
  const user = await getUser(request);
  if (!user) return Response.json({ error: 'Sign in first.', code: 'sign_in' }, { status: 401 });

  const db = adminClient();
  const { data: profile } = await db.from('profiles').select('*').eq('id', user.id).maybeSingle();

  let workspace = null;
  if (isWorkspacePlan(plan)) {
    const id = String(body?.workspace_id || '');
    const role = await workspaceRole(db, user.id, id);
    if (!role) return Response.json({ error: 'Workspace not found.', code: 'not_found' }, { status: 404 });
    if (!can(role, 'billing.manage')) {
      return Response.json({ error: 'Only the workspace owner can change its plan.', code: 'forbidden' }, { status: 403 });
    }
    const { data: ws } = await db.from('workspaces').select('id, kind, subscription_status, dodo_customer_id').eq('id', id).maybeSingle();
    if (ws?.kind !== 'team') {
      return Response.json({ error: 'Team and Agency are for team workspaces. Create one first.', code: 'personal_workspace' }, { status: 409 });
    }
    if (ws.subscription_status === 'active') {
      return Response.json({ error: 'This workspace already has an active subscription. Change it from Manage billing.' }, { status: 409 });
    }
    workspace = { id: ws.id, dodo_customer_id: ws.dodo_customer_id };
  } else if (profile?.subscription_status === 'active') {
    return Response.json({ error: 'You already have an active subscription.' }, { status: 409 });
  }

  try {
    return Response.json({ url: await createCheckout(user, profile, interval, { plan, workspace }) });
  } catch (err) {
    console.error('[billing] checkout failed', err.message);
    return Response.json({ error: 'Could not start checkout. Try again in a minute.' }, { status: 502 });
  }
}
