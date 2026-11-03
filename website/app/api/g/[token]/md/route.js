// The Markdown of a shared guidelines document.

import { handlePublic } from '../../../../../lib/guidelines/service.js';
import { defaultDeps } from '../../../../../lib/guidelines/deps.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const deps = defaultDeps();
  if (!deps) return new Response('Unavailable.', { status: 503 });
  return handlePublic(request, deps, (await params).token, 'md');
}
