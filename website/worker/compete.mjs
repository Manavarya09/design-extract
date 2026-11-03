// The weekly Competitor Watch digest. The checks themselves need no code here:
// every site in a watch group is a weekly monitor, and the monitor worker
// already runs those and stores their snapshots. This job only reads the
// result once a week and emails it, from the daily run (daily.mjs).
//
// Everything goes through `deps`, so worker.test.mjs-style fakes can drive it.
// The real compete* deps are in compete-deps.mjs. A deps object without them
// (an older worker, the daily tests) simply does nothing.

import { sendBudget } from '../lib/alerts.js';
import { digestHeaders, digestReady, digestUnsubscribeUrl, renderCompeteDigest } from '../lib/compete/digest.js';

/**
 * Email every group that is due and has something to say. A group that has
 * not been read twice yet stays due, so it is tried again tomorrow. Returns
 * { sent, waiting, deferred, failed }.
 */
export async function sendCompeteDigests(deps, { now = new Date() } = {}) {
  const out = { sent: 0, waiting: 0, deferred: 0, failed: 0 };
  if (!deps.competeDue) return out;

  let budget = sendBudget(await deps.emailsSentToday(now));
  for (const group of await deps.competeDue()) {
    try {
      const loaded = await deps.competeLoad(group.id, now.getTime());
      if (!loaded || !digestReady(loaded.comparison)) { out.waiting++; continue; }

      const to = await deps.competeEmail(group.user_id);
      if (!to) { await deps.competeStamp(group.id, now); continue; }   // nobody to send to: do not retry daily
      if (budget <= 0) { out.deferred++; continue; }

      const unsubscribeUrl = deps.hmacSecret ? digestUnsubscribeUrl(deps.apiBase, group.id, deps.hmacSecret) : null;
      const msg = renderCompeteDigest({ group: loaded.group, comparison: loaded.comparison, siteUrl: deps.siteUrl, unsubscribeUrl });
      const res = await deps.sendEmail({ to, ...msg, headers: digestHeaders(unsubscribeUrl) });
      if (res.sent || res.logged) {
        budget--;
        out.sent++;
        await deps.countEmail(now);
        await deps.competeStamp(group.id, now);
      } else {
        deps.log('compete digest not sent', group.id, res.error);
        out.failed++;
      }
    } catch (err) {
      deps.log('compete digest failed', group.id, err.message);
      out.failed++;
    }
  }
  return out;
}
