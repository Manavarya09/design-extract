// One Market Intel check of one competitor, start to finish. Every side
// effect goes through `deps` (intel-deps.mjs has the real ones), so
// intel.test.mjs runs the whole flow against fakes.
//
//   scheduled run  capture every watched page (+ design + sitemap), diff
//                  against the baseline capture, hold what changed as pending
//   confirm run    30 minutes and then 2 hours later, re-capture only the
//                  pages with something pending; a change seen again on both
//                  is confirmed, cropped, stored and (when it is big) alerted
//
// Not paid in credits: the plan's competitor allowance bounds the work.

import { robotsAllows } from '../lib/monitor-logic.js';
import { detectChanges, watchValues, competitorName } from '../lib/intel/detect.js';
import { volatileKeys, VOLATILE_WINDOW } from '../lib/intel/noise.js';
import { needsDesign, pagesToRecheck, reconcile } from '../lib/intel/confirm.js';
import { importance, isInstant } from '../lib/intel/rank.js';
import { instantAllowed, nextCheckAt } from '../lib/intel/plan.js';
import { whatLine, whyLine } from '../lib/intel/copy.js';
import { cropPair } from '../lib/intel/crop.js';
import { filterPages } from '../lib/intel/safety.js';

export const PAGES_MAX_AGE_MS = 30 * 86_400_000;   // rediscover pages monthly
const FAIL_AFTER = 3;

function backoffMs(failures) {
  return Math.min(48, 6 * 2 ** Math.max(0, failures - 1)) * 3_600_000;
}

/** Run one claimed competitor. Never throws. Returns an outcome string. */
export async function runIntelJob(comp, deps) {
  const now = deps.now();
  const at = new Date(now);
  const done = { last_checked_at: at.toISOString(), lease_until: null };

  const fail = async (error, extra = {}) => {
    const failures = (comp.consecutive_failures || 0) + 1;
    const message = String(error?.message || error).slice(0, 300);
    await deps.updateCompetitor(comp.id, {
      ...done, consecutive_failures: failures, last_error: message,
      status: failures >= FAIL_AFTER ? 'failing' : comp.status === 'failing' ? 'failing' : 'active',
      next_run_at: new Date(now + backoffMs(failures)).toISOString(),
      pending: null,   // a failed run cannot confirm anything
      ...extra,
    });
    return 'failed';
  };

  try {
    const safe = await deps.assertPublicUrl(comp.url);
    if (!safe.ok) return fail(`blocked: ${safe.reason || 'address is not public'}`, { status: 'blocked' });
    const robots = await deps.fetchRobots(comp.url).catch(() => null);
    if (!robotsAllows(robots, '/')) return fail('robots.txt does not allow the designlang bot', { status: 'paused' });

    const confirming = !!comp.pending?.items?.length;
    // Every page we load or keep must be on this competitor's site and public,
    // checked now (a stored page list is not trusted).
    const allowPages = async (list) => {
      const f = await filterPages(list, comp.url, { assert: deps.assertPublicUrl });
      if (f.blocked.length) deps.log('intel pages blocked', comp.host, f.blocked.map((b) => `${b.url} (${b.reason})`).join(', '));
      return f.pages;
    };
    const stored = comp.pages?.length ? await allowPages(comp.pages) : [];
    const pagesFresh = stored.length && comp.pages_at && now - Date.parse(comp.pages_at) < PAGES_MAX_AGE_MS;
    const res = await deps.capture({
      origin: comp.url,
      allowPages,
      pages: pagesFresh ? stored : null,
      only: confirming ? pagesToRecheck(comp.pending) : null,
      design: !confirming || needsDesign(comp.pending),
      sitemap: !confirming,
      prevSitemap: comp.sitemap_paths || null,
    });
    const capture = res.capture;
    const savedPages = res.pages?.length ? await allowPages(res.pages) : [];
    const captureId = await deps.saveCapture({ competitor: comp, kind: confirming ? 'confirm' : 'scheduled', data: capture, shots: Object.keys(res.shots || {}) });
    await deps.writeShots(captureId, res.shots || {}).catch((e) => deps.log('intel shots not saved', e.message));

    const plan = await deps.planFor(comp.workspace_id);
    const base = comp.baseline_capture ? await deps.loadCapture(comp.baseline_capture) : null;
    const history = [...(Array.isArray(comp.history) ? comp.history : []), watchValues(capture)].slice(-VOLATILE_WINDOW);
    const patch = {
      ...done, consecutive_failures: 0, last_error: null, status: 'active', history,
      ...(!pagesFresh && savedPages.length && { pages: savedPages, pages_at: at.toISOString() }),
      ...(pagesFresh && stored.length < comp.pages.length && { pages: stored }),   // forget pages that are no longer safe
      ...(res.sitemapPaths && { sitemap_paths: res.sitemapPaths }),
    };

    if (!base) {
      await deps.updateCompetitor(comp.id, { ...patch, baseline_capture: captureId, pending: null, next_run_at: nextCheckAt(plan, comp.id, now).toISOString() });
      return 'baseline';
    }

    const volatile = volatileKeys(history);
    const { changes, suppressed } = detectChanges(base.data, capture, { volatile });
    if (suppressed.length) deps.log('intel suppressed', comp.host, suppressed.map((s) => s.key).join(', '));
    const r = reconcile({ pending: comp.pending, detected: changes, captureId, now });
    if (r.dropped.length) deps.log('intel dropped', comp.host, r.dropped.map((d) => `${d.key}:${d.reason}`).join(', '));

    const name = comp.name || competitorName(comp.url);
    let alerts = 0;
    for (const c of r.confirmed) {
      const crops = c.region?.page
        ? await cropPair({
          before: await deps.loadShot(base.id, c.region.page).catch(() => null),
          after: res.shots?.[c.region.page] || await deps.loadShot(c.first_capture, c.region.page).catch(() => null),
          box: c.region.box,
        })
        : { before: null, after: null };
      const row = {
        competitor_id: comp.id, watchlist_id: comp.watchlist_id, workspace_id: comp.workspace_id,
        key: c.key, category: c.category, kind: c.kind, severity: c.severity, confidence: c.confidence,
        importance: importance(c, { own: comp.role === 'own' }), page: c.page, url: c.url,
        from_value: c.from ?? null, to_value: c.to ?? null, facts: c.facts, region: c.region, confirmations: c.confirmations,
        before_capture: base.id, after_capture: captureId, shots: { before: !!crops.before, after: !!crops.after },
        detected_at: comp.pending?.since || at.toISOString(), confirmed_at: at.toISOString(),
      };
      const changeId = await deps.insertChange(row);
      if (crops.before || crops.after) await deps.writeCrops(changeId, crops).catch((e) => deps.log('intel crops not saved', e.message));
      if (comp.role !== 'own' && isInstant(c) && await deps.instantEnabled(comp.watchlist_id)) {
        const sent = await deps.instantSentToday(comp.workspace_id, at);
        if (instantAllowed(sent)) {
          await deps.sendInstant({ comp, change: { ...c, id: changeId, shots: row.shots }, what: whatLine(c, name), why: whyLine(c) });
          await deps.markAlerted(changeId, at);
          alerts++;
        }
      }
    }

    await deps.updateCompetitor(comp.id, {
      ...patch,
      pending: r.pending,
      baseline_capture: r.moveBaseline ? captureId : base.id,
      next_run_at: (r.nextRunInMin ? new Date(now + r.nextRunInMin * 60_000) : nextCheckAt(plan, comp.id, now)).toISOString(),
    });
    if (r.confirmed.length) return `confirmed:${r.confirmed.length}${alerts ? `:alerted:${alerts}` : ''}`;
    return r.pending ? `pending:${r.pending.items.length}` : 'quiet';
  } catch (err) {
    return fail(err);
  }
}
