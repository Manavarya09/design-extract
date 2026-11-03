// GET /api/intel/shots?c=<change id>&s=before|after&t=<token>
// A before/after crop. The token is an HMAC over the change id and side
// (lib/intel/brief.js), so emails and shared briefs can show the image
// without a session, and nobody can walk other changes' ids.

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { verifyShotToken } from '../../../../lib/intel/brief.js';
import { isUuid } from '../../../../lib/intel/api.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const missing = () => new Response('Not found', { status: 404, headers: { 'cache-control': 'no-store' } });

export async function GET(request) {
  const q = new URL(request.url).searchParams;
  const id = q.get('c');
  const side = q.get('s');
  const secret = process.env.INTEL_SHOT_SECRET || process.env.WORKER_HMAC_SECRET || '';
  if (!isUuid(id) || !['before', 'after'].includes(side) || !verifyShotToken(id, side, q.get('t'), secret)) return missing();
  if (!process.env.DATA_DIR) return missing();
  const buf = await readFile(join(process.env.DATA_DIR, 'intel', 'changes', `${id}-${side}.webp`)).catch(() => null);
  if (!buf) return missing();
  return new Response(buf, {
    headers: { 'content-type': 'image/webp', 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' },
  });
}
