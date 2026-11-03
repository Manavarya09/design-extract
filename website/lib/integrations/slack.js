// Slack: webhook URL validation, Block Kit messages and the guarded send.
// Everything except sendSlack is pure and covered by integrations-slack.test.js.

import { assertPublicUrl } from '../net-guard.js';
import { humanizeKey, hostOf, formatValue } from '../email.js';

export const SLACK_HOST = 'hooks.slack.com';
// /services/T<team>/B<bot>/<secret>
const PATH_RE = /^\/services\/T[A-Z0-9]{6,20}\/B[A-Z0-9]{6,20}\/[A-Za-z0-9]{16,40}$/;

/**
 * Accept only a classic Slack incoming-webhook URL: https, exactly
 * hooks.slack.com, default port, no credentials, query or fragment, and the
 * /services/T../B../secret path. Returns { ok: true, url, hint } or
 * { ok: false, reason }. `hint` is a masked form that is safe to show.
 */
export function validateSlackWebhook(raw) {
  const text = typeof raw === 'string' ? raw.trim() : '';
  if (!text) return { ok: false, reason: 'Paste your Slack incoming-webhook URL.' };
  if (text.length > 200) return { ok: false, reason: 'That does not look like a Slack webhook URL.' };
  let u;
  try { u = new URL(text); } catch { return { ok: false, reason: 'That is not a valid URL.' }; }
  if (u.protocol !== 'https:') return { ok: false, reason: 'The webhook URL must start with https://.' };
  if (u.hostname.toLowerCase() !== SLACK_HOST) return { ok: false, reason: `Only https://${SLACK_HOST}/... webhooks are accepted.` };
  if (u.port || u.username || u.password || u.search || u.hash) return { ok: false, reason: 'That does not look like a Slack webhook URL.' };
  if (!PATH_RE.test(u.pathname)) return { ok: false, reason: 'The path should look like /services/T.../B.../....' };
  return { ok: true, url: `https://${SLACK_HOST}${u.pathname}`, hint: `${SLACK_HOST}/services/.../${u.pathname.slice(-4)}` };
}

// ---- text helpers --------------------------------------------------------

const CONTROL = /[\u0000-\u0008\u000b-\u001f\u007f‪-‮⁦-⁩]/g;

// Slack mrkdwn needs & < > escaped; this also stops <!channel> and <@U..>
// tricks in text that came from a monitored site.
export function esc(s) {
  return String(s ?? '').replace(CONTROL, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

const code = (s) => `\`${esc(s).replace(/`/g, "'")}\``;
const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

const HEX = /^#[0-9a-f]{6}$/i;

// A coloured square emoji that is closest to the hex, so a colour change
// reads at a glance in plain text.
export function swatch(hex) {
  if (!HEX.test(String(hex))) return '';
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (s < 0.14 || l < 0.1 || l > 0.92) return l < 0.5 ? '⬛' : '⬜';
  let h;
  if (max === r) h = ((g - b) / d + 6) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h *= 60;
  if (h >= 15 && h < 45 && l < 0.4) return '🟫';
  if (h < 15 || h >= 345) return '🟥';
  if (h < 45) return '🟧';
  if (h < 70) return '🟨';
  if (h < 170) return '🟩';
  if (h < 260) return '🟦';
  return '🟪';
}

// "🟪 `#8a4fe0`" for a colour, "`Inter`" for the rest.
export function valueText(v) {
  const { text, hex } = formatValue(v);
  return hex ? `${swatch(hex)} ${code(hex)}` : code(text);
}

export function changeLine(c) {
  const label = esc(c.label || humanizeKey(c.key));
  if (c.kind === 'added') return `• *${label}* added ${valueText(c.to)}`;
  if (c.kind === 'removed') return `• *${label}* removed ${valueText(c.from)}`;
  return `• *${label}* ${valueText(c.from)} → ${valueText(c.to)}`;
}

function link(url, label) {
  return /^https:\/\/[^\s<>|]+$/.test(String(url)) ? `<${url}|${esc(label)}>` : null;
}

// ---- messages ------------------------------------------------------------

const SEVERITY_LABEL = { major: 'Major', minor: 'Minor', patch: 'Patch' };

/**
 * One confirmed monitor alert.
 *   summary  the alert's stored summary (headline, host, score, severity, count, changes[])
 *   diffUrl  the compare view
 */
export function buildAlertMessage({ summary, severity, url, diffUrl }) {
  const s = summary || {};
  const changes = Array.isArray(s.changes) ? s.changes : [];
  const host = s.host || hostOf(url);
  const more = Math.max(0, (s.count || changes.length) - changes.length);
  const lines = changes.slice(0, 6).map(changeLine);
  const sev = SEVERITY_LABEL[severity] || 'Change';
  const blocks = [
    { type: 'header', text: { type: 'plain_text', text: cut(`Design change on ${host}`, 150), emoji: false } },
    {
      type: 'section',
      text: { type: 'mrkdwn', text: cut(`*${esc(s.headline || `${changes.length} design changes`)}*`, 2900) },
      fields: [
        { type: 'mrkdwn', text: `*Severity*\n${sev}` },
        { type: 'mrkdwn', text: `*Drift score*\n${Number(s.score ?? 0).toFixed(1)} / 100` },
      ],
    },
  ];
  if (lines.length) {
    blocks.push({ type: 'section', text: { type: 'mrkdwn', text: cut(lines.join('\n') + (more ? `\n_and ${more} more in the full diff_` : ''), 2900) } });
  }
  const diff = link(diffUrl, 'See the full diff');
  blocks.push({ type: 'context', elements: [{ type: 'mrkdwn', text: `${diff ? `${diff}  ·  ` : ''}${esc(host)}  ·  held up on a second check` }] });
  return { text: esc(`Design change on ${host}: ${s.headline || 'see the diff'}`), blocks };
}

/**
 * The weekly report built by weekly.js.
 *   report { weekLabel, sites: [{ host, url, checks, failed, changes, trend, scores, spark, latest, topChanges[] , diffUrl }], totals }
 */
export function buildWeeklyMessage({ report, siteUrl }) {
  const sites = report.sites || [];
  const blocks = [
    { type: 'header', text: { type: 'plain_text', text: cut(`Weekly design report, ${report.weekLabel}`, 150), emoji: false } },
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: report.totals.changes
          ? `*${report.totals.changes}* confirmed change${report.totals.changes === 1 ? '' : 's'} across *${report.totals.sitesChanged}* of ${sites.length} monitored site${sites.length === 1 ? '' : 's'}.`
          : `No confirmed design changes on your ${sites.length} monitored site${sites.length === 1 ? '' : 's'} this week.`,
      },
    },
  ];
  for (const s of sites.slice(0, 20)) {
    const head = `*${esc(s.host)}*  ${esc(s.spark)}  drift ${s.latest == null ? 'n/a' : s.latest.toFixed(1)} (${esc(s.trendLabel)})`;
    const body = s.topChanges.length
      ? s.topChanges.map(changeLine).join('\n')
      : s.checks > 0 && s.failed >= s.checks ? '_Could not be reached this week._' : '_No changes._';
    blocks.push({ type: 'divider' });
    blocks.push({ type: 'section', text: { type: 'mrkdwn', text: cut(`${head}\n${body}`, 2900) } });
    const diff = s.diffUrl && link(s.diffUrl, 'See the full diff');
    if (diff) blocks.push({ type: 'context', elements: [{ type: 'mrkdwn', text: diff }] });
    if (blocks.length >= 46) break;
  }
  const manage = link(`${String(siteUrl || 'https://designlang.app').replace(/\/$/, '')}/integrations`, 'Manage this report');
  blocks.push({ type: 'context', elements: [{ type: 'mrkdwn', text: manage || 'Manage this report on designlang.app/integrations' }] });
  return { text: `Weekly design report, ${report.weekLabel}`, blocks: blocks.slice(0, 50) };
}

export function buildTestMessage() {
  return {
    text: 'designlang is connected to this channel.',
    blocks: [
      { type: 'section', text: { type: 'mrkdwn', text: '*designlang is connected.*\nMonitor alerts and the weekly design report will arrive in this channel. Here is how a colour looks: 🟪 `#8a4fe0`' } },
    ],
  };
}

// ---- sending -------------------------------------------------------------

/**
 * POST a message to a stored webhook. Never throws. The URL is validated
 * again here (a stored value is not trusted), the name is resolved through
 * the same public-address check the rest of the server uses, and redirects
 * are never followed.
 * Returns { ok: true } or { ok: false, error, revoked?, retry? }.
 */
export async function sendSlack(webhookUrl, message, { fetchImpl = fetch, checker, timeoutMs = 10_000 } = {}) {
  const v = validateSlackWebhook(webhookUrl);
  if (!v.ok) return { ok: false, error: v.reason };
  const safe = await assertPublicUrl(v.url, checker ? { checker } : {});
  if (!safe.ok) return { ok: false, error: 'The webhook address is not reachable.' };
  try {
    const res = await fetchImpl(v.url, {
      method: 'POST',
      redirect: 'manual',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(message),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (res.status === 200) return { ok: true };
    if (res.status === 404 || res.status === 410) return { ok: false, revoked: true, error: 'Slack says this webhook no longer exists. Create a new one.' };
    if (res.status === 403) return { ok: false, revoked: true, error: 'Slack refused the webhook. It may have been disabled.' };
    if (res.status === 429) return { ok: false, retry: true, error: 'Slack is rate limiting this webhook. Try again in a minute.' };
    if (res.status === 400) return { ok: false, error: 'Slack rejected the message.' };
    return { ok: false, retry: res.status >= 500, error: `Slack answered ${res.status}.` };
  } catch (err) {
    return { ok: false, retry: true, error: String(err?.name === 'TimeoutError' ? 'Slack did not answer in time.' : 'Could not reach Slack.') };
  }
}
