// GET /api/kit/:id — a finished kit: definitions, measured scores and the
// stored source/render images. Members of the project's workspace only.

import { handleGet } from '../../../../lib/kit/service.js';
import { defaultDeps, unavailable } from '../../../../lib/kit/deps.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const deps = defaultDeps();
  if (!deps) return unavailable();
  const { id } = await params;
  return handleGet(request, deps, id);
}
