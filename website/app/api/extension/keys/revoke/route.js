// POST /api/extension/keys/revoke  { id }

import { handleRevokeKey } from '../../../../../lib/extension/service.js';
import { defaultDeps, unavailable } from '../../../../../lib/extension/deps.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request) {
  const deps = defaultDeps();
  return deps ? handleRevokeKey(request, deps) : unavailable();
}
