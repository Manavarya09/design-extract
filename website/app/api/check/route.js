// POST /api/check — "check a snippet" on the project page. Signed-in owner,
// pure function over the project's latest snapshot; nothing is stored or logged.

import { handleCheck } from '../../../lib/context/service.js';
import { defaultDeps, unavailable } from '../../../lib/context/deps.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request) {
  const deps = defaultDeps();
  return deps ? handleCheck(request, deps) : unavailable();
}
