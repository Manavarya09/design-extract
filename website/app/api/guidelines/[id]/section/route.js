// POST /api/guidelines/:id/section { chapter } — write one chapter again.

import { handleRegenerate } from '../../../../../lib/guidelines/service.js';
import { defaultDeps, unavailable } from '../../../../../lib/guidelines/deps.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

export async function POST(request, { params }) {
  const deps = defaultDeps();
  return deps ? handleRegenerate(request, deps, (await params).id) : unavailable();
}
