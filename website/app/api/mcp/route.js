// POST /api/mcp — the Brand Context Server. A stateless MCP endpoint
// (Streamable HTTP, JSON responses) for one saved Vault project, selected by the
// bearer token. See lib/context/service.js.

import { handleMcp } from '../../../lib/context/service.js';
import { defaultDeps, unavailable } from '../../../lib/context/deps.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function handler(request) {
  const deps = defaultDeps();
  return deps ? handleMcp(request, deps) : unavailable();
}

export { handler as POST, handler as GET, handler as DELETE };
