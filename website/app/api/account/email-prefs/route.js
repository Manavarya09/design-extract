// GET  /api/account/email-prefs -> { prefs: { usage_summary, credit_warning }, labels }
// POST /api/account/email-prefs { usage_summary?: bool, credit_warning?: bool } -> same
// The optional account emails; transactional mail has no switch.

import { getUser, adminClient } from '../../../../lib/account.js';
import { PREFS, normalizePrefs } from '../../../../lib/email-prefs.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const view = (stored) => {
  const saved = normalizePrefs(stored);
  return { prefs: Object.fromEntries(Object.keys(PREFS).map((k) => [k, saved[k] !== false])), labels: PREFS };
};

export async function GET(request) {
  const user = await getUser(request);
  if (!user) return Response.json({ error: 'Sign in first.', code: 'sign_in' }, { status: 401 });
  const { data, error } = await adminClient().from('profiles').select('email_prefs').eq('id', user.id).maybeSingle();
  if (error) return Response.json({ error: 'Could not read your email settings.' }, { status: 503 });
  return Response.json(view(data?.email_prefs), { headers: { 'cache-control': 'no-store' } });
}

export async function POST(request) {
  const user = await getUser(request);
  if (!user) return Response.json({ error: 'Sign in first.', code: 'sign_in' }, { status: 401 });
  const body = await request.json().catch(() => null);
  const change = normalizePrefs(body);
  if (!Object.keys(change).length) return Response.json({ error: 'Nothing to change.', code: 'bad_request' }, { status: 400 });
  const db = adminClient();
  const { data } = await db.from('profiles').select('email_prefs').eq('id', user.id).maybeSingle();
  const next = { ...normalizePrefs(data?.email_prefs), ...change };
  const { error } = await db.from('profiles').update({ email_prefs: next }).eq('id', user.id);
  if (error) return Response.json({ error: 'Could not save your email settings.' }, { status: 503 });
  return Response.json(view(next));
}
