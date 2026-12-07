// GET /api/vault/search?q=#533afd or Inter&sim=exact|same|family|loose
// Find which of your projects use a colour or a font, in the newest snapshot
// of each page. Colours can match nearby values (sim). Read-only.

import { dbFailure, fail, requireUser } from '../../../../lib/vault/core.js';
import { hasTerms, maxDeFor, parseQuery } from '../../../../lib/dashboard/search.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;

  const sp = new URL(request.url).searchParams;
  const q = String(sp.get('q') || '').slice(0, 300);
  const parsed = parseQuery(q);
  if (!hasTerms(parsed)) return Response.json({ parsed, rows: [] });
  if (!parsed.hexes.length && !parsed.fonts.length) return fail(400, 'bad_request', 'Nothing to search for.');

  const { data, error } = await auth.db.rpc('search_tokens', {
    p_user: auth.user.id,
    p_hexes: parsed.hexes,
    p_fonts: parsed.fonts,
    p_max_de: maxDeFor(sp.get('sim')),
    p_limit: 200,
  });
  if (error) return dbFailure(error, 'search_tokens');
  return Response.json({ parsed, rows: data || [] }, { headers: { 'cache-control': 'no-store' } });
}
