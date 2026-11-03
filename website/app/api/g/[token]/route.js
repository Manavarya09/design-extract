// The public page of a shared guidelines document. The token is the key; a
// revoked link answers like an unknown one.

import { handlePublic } from '../../../../lib/guidelines/service.js';
import { defaultDeps } from '../../../../lib/guidelines/deps.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const deps = defaultDeps();
  if (!deps) return new Response('Unavailable.', { status: 503 });
  return handlePublic(request, deps, (await params).token, 'html');
}
