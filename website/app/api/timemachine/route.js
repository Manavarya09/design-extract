// GET  /api/timemachine            your histories, newest first (no timelines)
// GET  /api/timemachine?id=<id>    one history. The id is a job id, or a project
//                                  id (then its newest job).
// POST /api/timemachine            start one { url, max?, cadence?, from?, to?, timestamps? }
//
// Starting is one SQL call (create_timemachine_job) that checks Pro, makes the
// "<host> history" project and spends 1 credit per capture. The worker reads
// the captures in the background.

import { assertPublicUrl } from '../../../lib/vault/guard.js';
import { dbFailure, fail, requireUser } from '../../../lib/vault/core.js';
import { isUuid } from '../../../lib/vault/files.js';
import { mapNotStarted, mapStartError, ownerJob, parsePlanBody, planHistory } from '../../../lib/timemachine/api.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const LIST = 'id, project_id, url, host, status, credits, done_count, failed_count, summary, created_at, finished_at';

export async function GET(request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { user, db } = auth;
  const id = new URL(request.url).searchParams.get('id');

  if (!id) {
    const { data, error } = await db.from('timemachine_jobs').select(LIST).eq('user_id', user.id)
      .order('created_at', { ascending: false }).limit(30);
    if (error) return dbFailure(error, 'timemachine list');
    return Response.json({ jobs: data || [] }, { headers: { 'cache-control': 'no-store' } });
  }
  if (!isUuid(id)) return fail(404, 'not_found', 'History not found.');
  let { data: job } = await db.from('timemachine_jobs').select('*').eq('id', id).eq('user_id', user.id).maybeSingle();
  if (!job) {
    ({ data: job } = await db.from('timemachine_jobs').select('*').eq('project_id', id).eq('user_id', user.id)
      .order('created_at', { ascending: false }).limit(1).maybeSingle());
  }
  if (!job) return fail(404, 'not_found', 'History not found.');
  return Response.json({ job: ownerJob(job) }, { headers: { 'cache-control': 'no-store' } });
}

export async function POST(request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { user, db } = auth;

  let body;
  try { body = await request.json(); } catch { return fail(400, 'bad_request', 'Invalid JSON body.'); }
  const parsed = parsePlanBody(body);
  if (!parsed.ok) return fail(400, parsed.code, parsed.error);
  const safe = await assertPublicUrl(parsed.value.target.url);
  if (!safe.ok) return fail(400, 'bad_url', safe.reason || 'That address cannot be read.');

  let plan;
  try {
    plan = await planHistory(parsed.value);
  } catch (err) {
    return fail(err.code === 'archive_busy' ? 429 : 502, err.code || 'archive_down', err.message || 'The archive could not be reached.');
  }
  if (plan.picks.length < 2) return fail(404, 'too_few', 'The archive has too few captures of that page to show a history.');

  const { data, error } = await db.rpc('create_timemachine_job', {
    p_user: user.id, p_url: plan.url, p_host: plan.host, p_picks: plan.picks,
    p_params: { max: parsed.value.max, cadence: plan.cadence, from: parsed.value.from ?? null, to: parsed.value.to ?? null },
  });
  if (error) {
    const mapped = mapStartError(error.message);
    if (mapped) return fail(mapped.status, mapped.code, mapped.error);
    return dbFailure(error, 'create_timemachine_job');
  }
  if (!data?.started) {
    const m = mapNotStarted(data);
    return fail(m.status, m.code, m.error);
  }
  return Response.json({ id: data.job_id, project_id: data.project_id, credits: plan.credits, used: data.used, limit: data.limit }, { status: 201 });
}
