// The weekly design report: one email and one Slack message per user, built
// from the last seven days of every monitor they own. It runs from runDaily
// and gates itself on worker_state['weekly'] so it fires once per ISO week.
// Everything is injected through `deps` (see deps.mjs); a deps object without
// weeklyUsers (older tests, a worker without the feature) skips it.

import { sendBudget } from '../lib/alerts.js';
import { buildWeeklyReport, isoWeekKey, weeklyJobDue } from '../lib/integrations/weekly.js';
import { renderWeeklyEmail } from '../lib/integrations/weekly-email.js';
import { buildWeeklyMessage } from '../lib/integrations/slack.js';

export async function runWeekly(deps, { now = new Date(), hourUtc = 8 } = {}) {
  if (!deps.weeklyUsers) return null;
  const state = await deps.getState('weekly');
  if (!weeklyJobDue(state?.week, now, hourUtc)) return null;

  const out = { users: 0, emails: 0, slack: 0, skipped: 0, overBudget: 0 };
  let budget = sendBudget(await deps.emailsSentToday(now));
  for (const u of await deps.weeklyUsers()) {
    try {
      const rows = await deps.weeklyData(u.userId, new Date(now.getTime() - 7 * 86_400_000));
      if (!rows.length) { out.skipped++; continue; }
      out.users++;
      const report = buildWeeklyReport({ rows, now, siteUrl: deps.siteUrl });

      if (u.slack && deps.notifySlack) {
        const r = await deps.notifySlack(u.userId, 'weekly', buildWeeklyMessage({ report, siteUrl: deps.siteUrl }));
        if (r?.ok) out.slack++;
      }
      if (u.email) {
        if (budget <= 0) { out.overBudget++; continue; }
        const res = await deps.sendEmail({ to: u.email, ...renderWeeklyEmail({ report, siteUrl: deps.siteUrl }) });
        if (res.sent || res.logged) { budget--; out.emails++; await deps.countEmail(now); }
        else deps.log('weekly report not sent', u.userId, res.error);
      }
    } catch (err) {
      deps.log('weekly report failed for a user', u.userId, err.message);
    }
  }
  await deps.setState('weekly', { week: isoWeekKey(now) });
  return out;
}
