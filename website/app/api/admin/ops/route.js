// GET /api/admin/ops: the numbers behind /admin/ops. Admin only (a confirmed
// e-mail listed in ADMIN_EMAILS); anyone else gets a plain 404.

import { requireAdmin } from '../../../../lib/ops/admin.js';
import { buildAdminSnapshot } from '../../../../lib/ops/status.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const admin = await requireAdmin(request);
  if (admin instanceof Response) return admin;
  return Response.json(await buildAdminSnapshot(), { headers: { 'cache-control': 'no-store' } });
}
