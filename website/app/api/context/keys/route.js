// GET  /api/context/keys?project=<id>   list a project's tokens and usage
// POST /api/context/keys                create a token (returned once)

import { handleListKeys, handleCreateKey } from '../../../../lib/context/service.js';
import { defaultDeps, unavailable } from '../../../../lib/context/deps.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const deps = defaultDeps();
  return deps ? handleListKeys(request, deps) : unavailable();
}

export async function POST(request) {
  const deps = defaultDeps();
  return deps ? handleCreateKey(request, deps) : unavailable();
}
