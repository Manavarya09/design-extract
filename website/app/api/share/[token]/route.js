// GET /api/share/:token  the public, read-only view behind a share link.
// No sign-in. Only the whitelisted design data leaves (lib/dashboard/share.js).
// Revoked, expired and unknown links all answer 404 and nothing is cached, so
// a revoked link stops working immediately.

import { accountsConfigured, adminClient } from '../../../../lib/account.js';
import { loadPublicShare } from '../../../../lib/dashboard/share-server.js';
import { checkRate } from '../../../../lib/rate-limit.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const HEADERS = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' };

function reply(status, body) {
  return Response.json(body, { status, headers: HEADERS });
}

export async function GET(request, { params }) {
  if (!accountsConfigured()) return reply(503, { error: 'Share links are unavailable right now.', code: 'accounts_unavailable' });

  // Blunts token guessing and scraping; the tokens themselves are 128 random bits.
  const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  if (!checkRate(`share:${ip}`, { limit: 120, windowMs: 60_000 }).allowed) {
    return reply(429, { error: 'Too many requests. Try again in a minute.', code: 'rate_limited' });
  }

  const { token } = await params;
  const out = await loadPublicShare(adminClient(), token);
  if (out.payload) return reply(200, out.payload);
  return reply(out.status || 404, { error: 'This link has been revoked, has expired, or never existed.', code: out.code || 'not_found' });
}
