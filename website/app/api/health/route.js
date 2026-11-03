// GET /api/health: liveness. No dependencies; "the process answers".
// (server/api-server.mjs answers this before Next is involved too.)

import { liveness } from '../../../lib/ops/health.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export function GET() {
  return Response.json(liveness(), { headers: { 'cache-control': 'no-store' } });
}
