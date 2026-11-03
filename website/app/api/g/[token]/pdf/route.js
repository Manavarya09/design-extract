// The PDF of a shared guidelines document, made with the same pipeline as brand books.

import { handlePublic } from '../../../../../lib/guidelines/service.js';
import { defaultDeps } from '../../../../../lib/guidelines/deps.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(request, { params }) {
  const deps = defaultDeps();
  if (!deps) return new Response('Unavailable.', { status: 503 });
  return handlePublic(request, deps, (await params).token, 'pdf');
}
