// GET /api/ds/manage/[id]/export[?v=<n>]
//
// The docs site as a static ZIP the owner can host anywhere. Admins and owners
// only. Without v it is the version visitors see now (the pinned one, if any).

import { db, failure, requireUser } from '../../../../../../lib/dssite/http.js';
import { exportSite } from '../../../../../../lib/dssite/service.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(request, { params }) {
  const { id } = await params;
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  if (!UUID.test(id)) return Response.json({ error: 'Not found.', code: 'not_found' }, { status: 404 });
  const v = new URL(request.url).searchParams.get('v');
  try {
    const { zip, filename } = await exportSite(db(), user.id, id, { n: v ? Number(v) : null });
    return new Response(zip, {
      headers: {
        'content-type': 'application/zip',
        'content-disposition': `attachment; filename="${filename}"`,
        'cache-control': 'no-store',
      },
    });
  } catch (err) {
    return failure(err);
  }
}
