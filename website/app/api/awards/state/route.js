// GET /api/awards/state?host=<host>
//
// What anyone may know about a site's awards page: whether its owner has
// claimed it, and whether they have hidden or removed it. The site pages ask
// this so an owner's choice takes effect before the next build.

import { claimStore, answer } from '../../../../lib/awards/api.js';
import { publicState, normalizeHost, ClaimError } from '../../../../lib/awards/claims.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const host = new URL(request.url).searchParams.get('host');
  return answer(async () => {
    const store = claimStore();
    if (store) return publicState(store, host);
    const bare = normalizeHost(host);
    if (!bare) throw new ClaimError(400, 'bad_host', 'Not a website address.');
    return { host: bare, claimed: false, visibility: 'public' };
  });
}
