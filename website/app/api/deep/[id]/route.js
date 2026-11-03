// GET  /api/deep/:id                  status and progress (the page polls this), plus the
//                                     place in the queue while it waits
// POST /api/deep/:id { action: 'cancel' }
//        A queued job is cancelled and its credits handed back. A running one
//        stops at its next page, keeps what it read in no snapshot, and is
//        charged only for the pages it read.

import { releaseRun } from '../../../../lib/account.js';
import { fail, requireUser } from '../../../../lib/vault/core.js';
import { ownedJob, publicJob } from '../../../../lib/deep/api.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function position(db, job) {
  if (job.status !== 'queued') return null;
  const { data } = await db.rpc('deep_queue_position', { p_id: job.id });
  return data ?? null;
}

export async function GET(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  const job = await ownedJob(auth.db, auth.user, id);
  if (!job) return fail(404, 'not_found', 'Deep Crawl not found.');
  return Response.json({ job: publicJob(job, await position(auth.db, job)) }, { headers: { 'cache-control': 'no-store' } });
}

export async function POST(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { user, db } = auth;
  const { id } = await params;
  let body = {};
  try { body = await request.json(); } catch { /* no body */ }
  if (body?.action !== 'cancel') return fail(400, 'bad_request', 'Unknown action.');

  const job = await ownedJob(db, user, id, 'id, status, run_id');
  if (!job) return fail(404, 'not_found', 'Deep Crawl not found.');

  if (job.status === 'queued') {
    const { data } = await db.from('deep_jobs')
      .update({ status: 'cancelled', finished_at: new Date().toISOString(), run_id: null })
      .eq('id', id).eq('user_id', user.id).eq('status', 'queued').select('id');
    if (data?.length) {
      await releaseRun({ user, runId: job.run_id });
      return Response.json({ job: publicJob(await ownedJob(db, user, id)) });
    }
  }
  if (job.status === 'queued' || job.status === 'running') {
    await db.from('deep_jobs').update({ cancel_requested: true }).eq('id', id).eq('user_id', user.id).in('status', ['queued', 'running']);
    return Response.json({ job: publicJob(await ownedJob(db, user, id)) }, { status: 202 });
  }
  return fail(409, 'finished', 'That Deep Crawl has already finished.');
}
