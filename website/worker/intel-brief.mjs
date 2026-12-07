// The Monday brief: for every watchlist that has not had this ISO week's
// brief, rank the week's confirmed changes, let the fast model write the
// lead (validated in cite.js, template lines when it cannot), store it in
// intel_briefs (the /brief/<id> page and the dashboard card read it), and
// send it by email and Slack. Runs from the worker's daily housekeeping
// (daily.mjs); gated by briefDue() and by intel_due_briefs(week).

import { sendBudget } from '../lib/alerts.js';
import { isoWeekKey } from '../lib/integrations/weekly.js';
import { briefDue, BRIEF_HOUR_UTC } from '../lib/intel/plan.js';
import { finishBrief, newBriefId, planBrief, briefUrl } from '../lib/intel/brief.js';
import { writeLead } from '../lib/intel/copy.js';
import { buildBriefSlack, renderBriefEmail } from '../lib/intel/render.js';

/**
 * -> null when it is not time, else { briefs, emails, slack, failed, costUsd }
 */
export async function runIntelBriefs(deps, { now = new Date(), hourUtc = BRIEF_HOUR_UTC } = {}) {
  if (!deps.intelDueBriefs) return null;
  if (!briefDue(null, now, hourUtc)) return null;
  const week = isoWeekKey(now);
  const out = { briefs: 0, emails: 0, slack: 0, failed: 0, costUsd: 0 };
  let budget = sendBudget(await deps.emailsSentToday(now));
  for (const wl of await deps.intelDueBriefs(week)) {
    try {
      const data = await deps.briefData(wl, now);
      if (!data.competitors.length) { await deps.markBriefWeek(wl.id, week); continue; }
      const plan = planBrief({ competitors: data.competitors });
      const copy = await writeLead(plan.lead, { ai: deps.ai || null });
      if (copy.error && copy.error !== 'no_ai') deps.log('intel brief copy fell back to templates', wl.id, copy.error);
      const id = newBriefId();
      const brief = finishBrief({ id, watchlist: wl, plan, copy, weekKey: week, now, branding: data.branding || null });
      const saved = await deps.saveBrief({ id, watchlist: wl, week, brief, url: briefUrl(deps.siteUrl, id) });
      if (!saved) continue;   // another worker made this week's brief first
      out.briefs++;
      out.costUsd += brief.cost.usd || 0;
      deps.log('intel brief', wl.id, week, `lead ${brief.lead.length}`, `ai ${brief.copy.ai}/${brief.lead.length}`, `cost $${(brief.cost.usd || 0).toFixed(5)}`);

      const shotUrl = deps.shotUrl || null;
      let emailed = false, slacked = false;
      if (wl.brief_slack !== false && deps.notifySlack) {
        const r = await deps.notifySlack(wl.user_id, 'weekly', buildBriefSlack({ brief, siteUrl: deps.siteUrl, shotUrl }));
        if (r?.ok) { out.slack++; slacked = true; }
      }
      if (wl.brief_email !== false) {
        const to = await deps.userEmail(wl.user_id);
        if (to && budget > 0) {
          const msg = renderBriefEmail({ brief, siteUrl: deps.siteUrl, shotUrl, manageUrl: `${deps.siteUrl}/intel`, unsubscribeUrl: deps.briefUnsubscribeUrl?.(wl.id) || null });
          const res = await deps.sendEmail({ to, ...msg });
          if (res.sent || res.logged) { budget--; out.emails++; emailed = true; await deps.countEmail(now); }
          else deps.log('intel brief email not sent', wl.id, res.error);
        }
      }
      await deps.markBriefSent(id, { emailed, slacked, at: now });
      await deps.markBriefWeek(wl.id, week);
    } catch (err) {
      out.failed++;
      deps.log('intel brief failed', wl.id, err.message);
    }
  }
  out.costUsd = Math.round(out.costUsd * 1e6) / 1e6;
  return out;
}
