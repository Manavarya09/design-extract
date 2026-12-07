// POST /api/log/manage/[id]  { action, ... }   (owner only)
//   update     { title?, show_screenshots?, footer_line?, listed?, slug?, rotate_token? }
//   verify     check the DNS TXT record or /.well-known file
//   unpublish  take the page offline at once (entries are kept)
//   delete     remove the log and its entries

import { db, failure, requireUser } from '../../../../../lib/changelog/http.js';
import { deleteLog, unpublishLog, updateLog, verifyLog } from '../../../../../lib/changelog/publish.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const noStore = { 'cache-control': 'no-store' };

export async function POST(request, { params }) {
  const { id } = await params;
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  if (!UUID.test(id)) return Response.json({ error: 'Not found.', code: 'not_found' }, { status: 404 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.action !== 'string') {
    return Response.json({ error: 'action is required.', code: 'bad_request' }, { status: 400 });
  }
  try {
    const client = db();
    switch (body.action) {
      case 'update':
        return Response.json({ log: await updateLog(client, user.id, id, body) }, { headers: noStore });
      case 'verify':
        return Response.json({ log: await verifyLog(client, user.id, id) }, { headers: noStore });
      case 'unpublish':
        return Response.json({ log: await unpublishLog(client, user.id, id) }, { headers: noStore });
      case 'delete':
        await deleteLog(client, user.id, id);
        return Response.json({ ok: true }, { headers: noStore });
      default:
        return Response.json({ error: 'Unknown action.', code: 'bad_request' }, { status: 400 });
    }
  } catch (err) {
    return failure(err);
  }
}
