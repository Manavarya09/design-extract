// GET /api/account/usage/detail -> everything /account/usage draws:
//   { usage: { series, total, byTool, bySource, ring, ... }, limits: [...], billing: {...}, plan }
// Read-only; no credit is spent. The last 30 UTC days of runs come from
// daily_usage(); the ring and limits from credit_status and plans.

import { getUser, adminClient } from '../../../../../lib/account.js';
import { USAGE_DAYS, buildUsage, lastDays, limitRows } from '../../../../../lib/usage.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const user = await getUser(request);
  if (!user) return Response.json({ error: 'Sign in first.', code: 'sign_in' }, { status: 401 });
  const db = adminClient();
  const now = new Date();
  const from = new Date(`${lastDays(now, USAGE_DAYS)[0]}T00:00:00Z`);
  const to = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
  const head = { count: 'exact', head: true };

  const [credit, rows, profile, projects, monitors] = await Promise.all([
    db.from('credit_status').select('*').eq('user_id', user.id).maybeSingle(),
    db.rpc('daily_usage', { p_user: user.id, p_from: from.toISOString(), p_to: to.toISOString() }),
    db.from('profiles').select('subscription_status, billing_interval, current_period_end, dodo_customer_id, email_prefs').eq('id', user.id).maybeSingle(),
    db.from('projects').select('id', head).eq('user_id', user.id),
    db.from('monitors').select('id', head).eq('user_id', user.id),
  ]);
  if (credit.error || rows.error) {
    console.error('[account] usage detail failed', credit.error?.message || rows.error?.message);
    return Response.json({ error: 'Could not read your usage.' }, { status: 503 });
  }

  const planKey = credit.data?.plan || 'free';
  const { data: plan } = await db.from('plans').select('*').eq('key', planKey).maybeSingle();
  return Response.json({
    plan: planKey,
    usage: buildUsage({ rows: rows.data || [], credits: credit.data, now }),
    limits: limitRows({ plan, counts: { projects: projects.count || 0, monitors: monitors.count || 0 }, credits: credit.data }),
    billing: {
      status: profile.data?.subscription_status || null,
      interval: profile.data?.billing_interval || null,
      periodEnd: profile.data?.current_period_end || null,
      hasPortal: !!profile.data?.dodo_customer_id,
    },
  }, { headers: { 'cache-control': 'no-store' } });
}
