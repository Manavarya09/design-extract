// GET /api/agency/bulk/:id/export   a ZIP with one summary.json plus each finished page's snapshot

import { requireAgency, getBatch } from '../../../../../../lib/agency/service.js';
import { dbFailure } from '../../../../../../lib/vault/core.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const slug = (url) => String(url).replace(/^https?:\/\//, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').slice(0, 80) || 'page';

export async function GET(request, { params }) {
  const ctx = await requireAgency(request, 'bulk_access');
  if (ctx instanceof Response) return ctx;
  const { id } = await params;
  const out = await getBatch(ctx.db, ctx.user, id);
  if (out.response) return out.response;
  const ids = out.jobs.filter((j) => j.status === 'done' && j.snapshot_id).map((j) => j.snapshot_id);
  let snaps = [];
  if (ids.length) {
    const { data, error } = await ctx.db.from('snapshots').select('id, data').in('id', ids).eq('user_id', ctx.user.id);
    if (error) return dbFailure(error, 'export snapshots');
    snaps = data;
  }
  const JSZip = (await import('jszip')).default;
  const zip = new JSZip();
  const used = new Set();
  zip.file('summary.json', JSON.stringify({
    batch: out.batch, progress: out.progress,
    jobs: out.jobs.map(({ url, status, error, error_code, snapshot_id }) => ({ url, status, error, error_code, snapshot_id })),
  }, null, 2));
  for (const j of out.jobs) {
    const snap = snaps.find((s) => s.id === j.snapshot_id);
    if (!snap) continue;
    let name = slug(j.url);
    for (let n = 2; used.has(name); n++) name = `${slug(j.url)}-${n}`;
    used.add(name);
    zip.file(`pages/${name}.json`, JSON.stringify(snap.data, null, 2));
  }
  const buf = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
  return new Response(buf, { headers: { 'content-type': 'application/zip', 'content-disposition': `attachment; filename="bulk-${slug(out.batch.label || out.batch.id)}.zip"`, 'cache-control': 'no-store' } });
}
