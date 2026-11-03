// GET /api/deep/:id/report              the full report (JSON)
// GET /api/deep/:id/report?format=md    the cleanup plan, as a markdown download

import { fail, hostOf, requireUser } from '../../../../../lib/vault/core.js';
import { ownedJob } from '../../../../../lib/deep/api.js';
import { cleanupPlanMarkdown } from '../../../../../lib/deep/report.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  const job = await ownedJob(auth.db, auth.user, id, 'id, url, status, report, snapshot_id');
  if (!job) return fail(404, 'not_found', 'Deep Crawl not found.');
  if (job.status !== 'done' || !job.report) return fail(409, 'not_ready', 'This Deep Crawl has no report yet.');

  if (new URL(request.url).searchParams.get('format') === 'md') {
    const host = hostOf(job.url);
    return new Response(cleanupPlanMarkdown(job.report, { host }), {
      headers: {
        'content-type': 'text/markdown; charset=utf-8',
        'content-disposition': `attachment; filename="cleanup-plan-${host.replace(/[^a-z0-9.-]/gi, '-')}.md"`,
        'cache-control': 'private, no-store',
      },
    });
  }
  return Response.json({ report: job.report, snapshot_id: job.snapshot_id, url: job.url }, { headers: { 'cache-control': 'private, max-age=60' } });
}
