// GET /api/intel/competitors/:id  the competitor profile: timeline of changes,
// Time Machine history (when one was run for this host), current stack,
// pricing history and the design DNA card.

import { fail, ok, requireUser } from '../../../../../lib/compete/route-helpers.js';
import { changeView, competitorView, designDna, isUuid, pricingHistory, timeMachineSample, watchlistFor } from '../../../../../lib/intel/api.js';
import { whatLine } from '../../../../../lib/intel/copy.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  const notFound = fail({ status: 404, code: 'not_found', error: 'That competitor was not found.' });
  if (!isUuid(id)) return notFound;
  const { db } = auth;
  const { data: comp } = await db.from('intel_competitors').select('*').eq('id', id).maybeSingle();
  if (!comp) return notFound;
  const found = await watchlistFor(db, auth.user.id, comp.watchlist_id);
  if (!found) return notFound;

  // Time Machine histories are private: only one run in this workspace's projects counts.
  const { data: projects } = await db.from('projects').select('id').eq('workspace_id', found.watchlist.workspace_id).limit(500);
  const projectIds = (projects || []).map((p) => p.id);
  const [changes, latest, pricing, tm] = await Promise.all([
    db.from('intel_changes').select('*').eq('competitor_id', id).order('confirmed_at', { ascending: false }).limit(200),
    db.from('intel_captures').select('data, captured_at').eq('competitor_id', id).order('captured_at', { ascending: false }).limit(1).maybeSingle(),
    db.from('intel_captures').select('captured_at, pricing:data->pages->pricing->pricing').eq('competitor_id', id).order('captured_at', { ascending: false }).limit(120),
    projectIds.length
      ? db.from('timemachine_jobs').select('id, status, timeline, rebrands, host, finished_at').in('project_id', projectIds).eq('host', comp.host).eq('status', 'done').order('finished_at', { ascending: false }).limit(1).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  const name = comp.name;
  const current = latest.data?.data || null;
  return ok({
    competitor: competitorView(comp),
    watchlist: { id: found.watchlist.id, name: found.watchlist.name },
    timeline: (changes.data || []).map((x) => ({ ...changeView(x), line: whatLine({ ...x, from: x.from_value, to: x.to_value }, name) })),
    dna: designDna(current),
    captured_at: latest.data?.captured_at || null,
    headline: current?.pages?.home?.headline || null,
    pricing: pricingHistory(pricing.data || []),
    timemachine: timeMachineSample(tm.data),
  });
}
