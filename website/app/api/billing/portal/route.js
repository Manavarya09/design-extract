// POST /api/billing/portal { workspace_id? } → { url } of the Dodo customer portal, where the signed-in
// user can change their card or cancel. With workspace_id it opens the team
// workspace's billing, for its owner only.

import { getUser, adminClient } from '../../../../lib/account.js';
import { billingConfigured, createPortalLink } from '../../../../lib/billing.js';
import { can } from '../../../../lib/workspace/permissions.js';
import { workspaceRole } from '../../../../lib/workspace/access.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request) {
  if (!billingConfigured()) return Response.json({ error: 'Payments are not set up yet.' }, { status: 503 });
  const user = await getUser(request);
  if (!user) return Response.json({ error: 'Sign in first.', code: 'sign_in' }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const db = adminClient();

  let customerId;
  let returnPath = '/account';
  if (body?.workspace_id) {
    const role = await workspaceRole(db, user.id, String(body.workspace_id));
    if (!role) return Response.json({ error: 'Workspace not found.', code: 'not_found' }, { status: 404 });
    if (!can(role, 'billing.manage')) {
      return Response.json({ error: 'Only the workspace owner can manage billing.', code: 'forbidden' }, { status: 403 });
    }
    const { data: ws } = await db.from('workspaces').select('dodo_customer_id').eq('id', body.workspace_id).maybeSingle();
    customerId = ws?.dodo_customer_id;
    returnPath = '/workspace';
  } else {
    const { data: profile } = await db.from('profiles').select('dodo_customer_id').eq('id', user.id).maybeSingle();
    customerId = profile?.dodo_customer_id;
  }
  if (!customerId) return Response.json({ error: 'No subscription yet.' }, { status: 404 });
  try {
    return Response.json({ url: await createPortalLink(customerId, returnPath) });
  } catch (err) {
    console.error('[billing] portal failed', err.message);
    return Response.json({ error: 'Could not open billing. Try again in a minute.' }, { status: 502 });
  }
}
