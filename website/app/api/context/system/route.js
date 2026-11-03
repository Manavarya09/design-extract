// GET /api/context/system — the typed design system for `designlang check
// --context`. Bearer context token; counts as one call.

import { handleSystem } from '../../../../lib/context/service.js';
import { defaultDeps, unavailable } from '../../../../lib/context/deps.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const deps = defaultDeps();
  return deps ? handleSystem(request, deps) : unavailable();
}
