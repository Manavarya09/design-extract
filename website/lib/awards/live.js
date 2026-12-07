// A site's live standing for the badge and the certificate: the board as
// built from the readings, minus anything its owner has hidden or removed.

import { awardsView, siteView, palette, fmtDate } from './view.js';
import { kindById, leagueById } from './categories.js';
import { normalizeHost } from './claims.js';
import { claimStore } from './api.js';
import { METHOD_VERSION } from './crafts.js';

// -> { site, stand, honours } or null when the site is not on the board or
// its owner has taken it off.
export async function liveSite(input) {
  const host = normalizeHost(input);
  if (!host) return null;
  const v = siteView(host, awardsView());
  if (!v) return null;
  try {
    const claim = await claimStore()?.findVerifiedByHost(host);
    if (claim && claim.visibility !== 'public') return null;
  } catch (e) {
    console.error('[awards] claim lookup failed', e?.message);
  }
  return v;
}

export function certificateData({ site, stand, honours }) {
  return {
    name: site.name, host: site.host, overall: site.result.overall,
    rank: stand.overall.rank, of: stand.overall.of, tied: stand.overall.tied,
    kind: kindById(site.kind).label, league: leagueById(site.league)?.label || null,
    honours: honours.filter((h) => !/^Site of the (day|week)/.test(h.label)).map((h) => h.label),
    palette: palette(site, 8), readAt: fmtDate(site.readAt), methodVersion: METHOD_VERSION,
  };
}
