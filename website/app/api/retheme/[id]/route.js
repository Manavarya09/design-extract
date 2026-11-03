// GET /api/retheme/:id: one re-theme run with its result and thumbnails.
// Members of the run's workspace only.

import { handleGet } from '../../../../lib/retheme/service.js';
import { defaultDeps, unavailable } from '../../../../lib/retheme/deps.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const deps = defaultDeps();
  if (!deps) return unavailable();
  const { id } = await params;
  return handleGet(request, deps, id);
}
