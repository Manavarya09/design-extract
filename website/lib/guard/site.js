// Live-site drift: after a monitor stores a snapshot of the brand's own
// project, score it against the brand rules, keep the score, and alert (Slack
// and email) when the site crosses below the workspace's threshold. Called by
// the worker; every side effect goes through `deps`, and it never throws.

import { sanitizeRules } from './rules.js';
import { siteScore, shouldAlert } from './drift.js';
import { esc } from '../integrations/slack.js';
import { escapeHtml, shell, button } from '../email.js';

const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return 'your site'; } };

export function driftSlackMessage({ url, score, threshold, offBrand, siteUrl }) {
  const host = hostOf(url);
  const lines = offBrand.slice(0, 5).map((o) => `• \`${esc(o.value)}\` ${o.kind}${o.nearest ? `, nearest brand value \`${esc(o.nearest)}\`` : ''}`);
  return {
    text: esc(`${host} drifted off brand: ${score}/100 (threshold ${threshold})`),
    blocks: [
      { type: 'header', text: { type: 'plain_text', text: `${host} drifted off brand`.slice(0, 150), emoji: false } },
      { type: 'section', fields: [{ type: 'mrkdwn', text: `*Brand score*\n${score} / 100` }, { type: 'mrkdwn', text: `*Alert below*\n${threshold}` }] },
      ...(lines.length ? [{ type: 'section', text: { type: 'mrkdwn', text: lines.join('\n').slice(0, 2900) } }] : []),
      { type: 'context', elements: [{ type: 'mrkdwn', text: `<${siteUrl}/guard|Open Brand Guard>` }] },
    ],
  };
}

export function driftEmail({ url, score, threshold, offBrand, siteUrl }) {
  const host = escapeHtml(hostOf(url));
  const rows = offBrand.slice(0, 6).map((o) => `<li><code>${escapeHtml(o.value)}</code> ${escapeHtml(o.kind)}${o.nearest ? `, nearest <code>${escapeHtml(o.nearest)}</code>` : ''}</li>`).join('');
  return {
    subject: `${hostOf(url)} drifted off brand (${score}/100)`,
    html: shell({
      preheader: `Brand score ${score}, below your ${threshold} threshold.`,
      body: `<h1 style="margin:0 0 12px;font-size:22px">${host} drifted off brand</h1><p>The live site now scores <strong>${score}/100</strong> against your brand rules, below your alert threshold of ${threshold}.</p>${rows ? `<p>Values that are not in the brand:</p><ul>${rows}</ul>` : ''}${button(`${siteUrl}/guard`, 'Open Brand Guard')}`,
    }),
    text: `${hostOf(url)} scores ${score}/100 against your brand (threshold ${threshold}). ${siteUrl}/guard`,
  };
}

/**
 * recordSiteDrift({ deps, monitor, snapshotId, snapshot })
 * deps: { guardBrandForProject, recordSiteScore, updateGuardBrand, notifySlack, userEmail, sendEmail, siteUrl, now, log }
 */
export async function recordSiteDrift({ deps, monitor, snapshotId, snapshot }) {
  try {
    const brand = await deps.guardBrandForProject(monitor.project_id);
    if (!brand?.rules || (monitor.workspace_id && brand.workspace_id !== monitor.workspace_id)) return null;
    const { score, offBrand } = siteScore(snapshot, sanitizeRules(brand.rules));
    const now = deps.now();
    await deps.recordSiteScore({ workspace_id: brand.workspace_id, snapshot_id: snapshotId, url: String(monitor.url).slice(0, 2048), score, off_brand: offBrand.slice(0, 15) });
    const alert = shouldAlert({ previous: brand.site_score, current: score, threshold: brand.alert_threshold, lastAlertAt: brand.last_alert_at, now });
    await deps.updateGuardBrand(brand.workspace_id, { site_score: score, site_scored_at: new Date(now).toISOString(), ...(alert ? { last_alert_at: new Date(now).toISOString() } : {}) });
    if (alert) {
      const facts = { url: monitor.url, score, threshold: brand.alert_threshold, offBrand, siteUrl: deps.siteUrl };
      if (brand.alert_slack) await deps.notifySlack(monitor.user_id, 'alert', driftSlackMessage(facts));
      if (brand.alert_email) {
        const to = await deps.userEmail(monitor.user_id);
        if (to) await deps.sendEmail({ to, ...driftEmail(facts) });
      }
    }
    return { score, alerted: alert };
  } catch (err) {
    deps.log?.('guard drift failed', err?.message);
    return null;
  }
}
