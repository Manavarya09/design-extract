// GET  /api/extension/keys   your extension keys
// POST /api/extension/keys   make a key (returned once)

import { handleCreateKey, handleListKeys } from '../../../../lib/extension/service.js';
import { defaultDeps, unavailable } from '../../../../lib/extension/deps.js';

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
