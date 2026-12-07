// GET  /api/account/onboarding -> the signed-in user's onboarding view
//        { steps, goal, done, total, pct, next, status, showWelcome, showChecklist }
// POST /api/account/onboarding { goal } | { step } | { seen: true } | { dismiss: true } | { restart: true } | { finish: true }
//        -> the new view
//
// Progress is stored on profiles.onboarding. The steps are the three jobs
// (re-theme, Brand Guard, competitor intel); a job also counts as set up when
// the account already has it. The re-theme and Guard tables belong to those
// jobs; until they exist the count is 0 and only saved progress counts.
// The first GET sends the welcome email, once.

import { getUser, adminClient } from '../../../../lib/account.js';
import { applyOnboarding, normalizeOnboarding, onboardingView, syncFromFacts, STEP_IDS } from '../../../../lib/onboarding.js';
import { sendWelcomeEmail } from '../../../../lib/lifecycle-email.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const count = async (q) => {
  const { count: n, error } = await q;
  return error ? 0 : n || 0;
};

async function facts(db, userId) {
  const head = { count: 'exact', head: true };
  // Guarded repos belong to a workspace (a GitHub App installation), not a user.
  const { data: members } = await db.from('workspace_members').select('workspace_id').eq('user_id', userId);
  const ws = (members || []).map((m) => m.workspace_id);
  const [rethemes, guardRepos, agentKeys, competeGroups] = await Promise.all([
    count(db.from('retheme_jobs').select('id', head).eq('user_id', userId)),
    ws.length ? count(db.from('guard_repos').select('id', head).in('workspace_id', ws).eq('enabled', true)) : 0,
    count(db.from('context_keys').select('id', head).eq('user_id', userId).is('revoked_at', null)),
    count(db.from('compete_groups').select('id', head).eq('user_id', userId)),
  ]);
  return { rethemes, guardRepos, agentKeys, competeGroups };
}

const headers = { 'cache-control': 'no-store' };

// Save finished work as steps, then answer with the view.
async function respond(db, userId, raw, { save = false } = {}) {
  const seen = await facts(db, userId);
  let state = raw;
  if (save) {
    state = syncFromFacts(raw, seen);
    if (JSON.stringify(state) !== JSON.stringify(normalizeOnboarding(raw))) await db.from('profiles').update({ onboarding: state }).eq('id', userId);
  }
  return Response.json(onboardingView(state, seen), { headers });
}

export async function GET(request) {
  const user = await getUser(request);
  if (!user) return Response.json({ error: 'Sign in first.', code: 'sign_in' }, { status: 401 });
  const db = adminClient();
  await db.from('profiles').upsert({ id: user.id, email: user.email }, { onConflict: 'id', ignoreDuplicates: true });
  const { data: profile, error } = await db.from('profiles').select('onboarding').eq('id', user.id).maybeSingle();
  if (error) return Response.json({ error: 'Could not read your setup progress.' }, { status: 503 });

  let state = profile?.onboarding;
  if (!onboardingView(state).welcomeEmailed) {
    const res = await sendWelcomeEmail(db, user.id);
    if (res.sent || res.skipped === 'already_sent') {
      state = applyOnboarding(state, { welcomeEmailed: true });
      await db.from('profiles').update({ onboarding: state }).eq('id', user.id);
    }
  }
  return respond(db, user.id, state, { save: true });
}

export async function POST(request) {
  const user = await getUser(request);
  if (!user) return Response.json({ error: 'Sign in first.', code: 'sign_in' }, { status: 401 });
  const body = await request.json().catch(() => null);
  const ok = body && typeof body === 'object'
    && (STEP_IDS.includes(body.goal) || STEP_IDS.includes(body.step) || body.seen === true || body.dismiss === true || body.restart === true || body.finish === true);
  if (!ok) return Response.json({ error: 'Unknown change.', code: 'bad_request' }, { status: 400 });

  const db = adminClient();
  const { data: profile, error } = await db.from('profiles').select('onboarding').eq('id', user.id).maybeSingle();
  if (error) return Response.json({ error: 'Could not save your progress.' }, { status: 503 });
  const state = applyOnboarding(profile?.onboarding, { goal: body.goal, step: body.step, seen: body.seen === true, dismiss: body.dismiss === true, restart: body.restart === true, finish: body.finish === true });
  const { error: saveError } = await db.from('profiles').update({ onboarding: state }).eq('id', user.id);
  if (saveError) return Response.json({ error: 'Could not save your progress.' }, { status: 503 });
  return respond(db, user.id, state);
}
