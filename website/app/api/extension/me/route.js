// GET /api/extension/me   the plan behind a dlx_ key (the extension's "is this key good" check)

import { handleMe } from '../../../../lib/extension/service.js';
import { defaultDeps, unavailable } from '../../../../lib/extension/deps.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const deps = defaultDeps();
  return deps ? handleMe(request, deps) : unavailable();
}
