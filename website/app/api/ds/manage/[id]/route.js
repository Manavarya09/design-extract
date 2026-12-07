// Owner routes for one docs site.
//   GET  /api/ds/manage/[id]                  the site, with its versions
//   POST /api/ds/manage/[id]  { action, ... }
//     update     { title?, brand?, password?, auto_update?, pinned_version?, listed?, slug?, rotate_token? }
//     verify     check the DNS TXT record or /.well-known file
//     rebuild    build a version from the project's newest snapshot now
//     unpublish  take the site offline at once (versions are kept)
//     delete     remove the site and its versions

import { db, failure, requireUser } from '../../../../../lib/dssite/http.js';
import { deleteSite, getOwnerSite, rebuildSite, unpublishSite, updateSite, verifySite } from '../../../../../lib/dssite/service.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const noStore = { 'cache-control': 'no-store' };
const missing = () => Response.json({ error: 'Not found.', code: 'not_found' }, { status: 404 });

export async function GET(request, { params }) {
  const { id } = await params;
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  if (!UUID.test(id)) return missing();
  try {
    return Response.json({ site: await getOwnerSite(db(), user.id, id) }, { headers: noStore });
  } catch (err) {
    return failure(err);
  }
}

export async function POST(request, { params }) {
  const { id } = await params;
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  if (!UUID.test(id)) return missing();
  const body = await request.json().catch(() => null);
  if (!body || typeof body.action !== 'string') {
    return Response.json({ error: 'action is required.', code: 'bad_request' }, { status: 400 });
  }
  try {
    const client = db();
    switch (body.action) {
      case 'update':
        return Response.json({ site: await updateSite(client, user.id, id, body) }, { headers: noStore });
      case 'verify':
        return Response.json({ site: await verifySite(client, user.id, id) }, { headers: noStore });
      case 'rebuild':
        return Response.json({ site: await rebuildSite(client, user.id, id) }, { headers: noStore });
      case 'unpublish':
        return Response.json({ site: await unpublishSite(client, user.id, id) }, { headers: noStore });
      case 'delete':
        await deleteSite(client, user.id, id);
        return Response.json({ ok: true }, { headers: noStore });
      default:
        return Response.json({ error: 'Unknown action.', code: 'bad_request' }, { status: 400 });
    }
  } catch (err) {
    return failure(err);
  }
}
