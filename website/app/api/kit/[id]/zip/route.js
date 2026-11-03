// GET /api/kit/:id/zip — the starter repo (Vite, React, Tailwind v4, Storybook).

import { handleZip } from '../../../../../lib/kit/service.js';
import { defaultDeps, unavailable } from '../../../../../lib/kit/deps.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const deps = defaultDeps();
  if (!deps) return unavailable();
  const { id } = await params;
  return handleZip(request, deps, id);
}
