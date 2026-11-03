// Email for monitor alerts: rendering and sending.
//
// Sending uses Resend's HTTP API with plain fetch (no SDK). Env:
//   RESEND_API_KEY   a Resend API key; without one, emails are logged instead
//   ALERTS_FROM      e.g. "designlang <alerts@designlang.app>" (ALERT_FROM
//                    is read too, since the plan spells it that way)
// Rendering is pure: every function returns { subject, html, text } and is
// covered by email.test.js. The look follows the site: navy header, purple
// button, lime accent, light grey page.

export const COLORS = {
  navy: '#1b1d3a',
  purple: '#8a4fe0',
  purpleTint: '#ece2fc',
  purpleInk: '#6d3fc4',
  lime: '#d4f56b',
  page: '#ececee',
  card: '#ffffff',
  ink: '#1c1f3b',
  muted: '#5b5f7a',
  hairline: '#e3e3e8',
};

const FONT = "-apple-system, 'Segoe UI', Helvetica, Arial, sans-serif";
const DEFAULT_SITE = 'https://designlang.app';

import { guardedFetch } from './ops/breaker.js';

export function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function emailConfig(env = process.env) {
  return {
    key: env.RESEND_API_KEY || '',
    from: env.ALERTS_FROM || env.ALERT_FROM || 'designlang <alerts@designlang.app>',
    siteUrl: (env.SITE_URL || DEFAULT_SITE).replace(/\/$/, ''),
  };
}

// ---- sending ------------------------------------------------------------

/**
 * Send one email. Never throws. Returns
 *   { sent: true, id }            delivered to Resend
 *   { sent: false, logged: true } no key set; the email was logged
 *   { sent: false, error }        Resend refused or the network failed
 */
export async function sendEmail({ to, subject, html, text, headers }, { env = process.env, fetchImpl = guardedFetch('resend'), log = console.log } = {}) {
  const cfg = emailConfig(env);
  if (!cfg.key) {
    log(`[email] RESEND_API_KEY not set, not sending. To: ${to} | Subject: ${subject}\n${text}`);
    return { sent: false, logged: true };
  }
  try {
    const res = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${cfg.key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: cfg.from, to: [to], subject, html, text, ...(headers && { headers }) }),
      signal: AbortSignal.timeout(15000),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return { sent: false, error: `resend ${res.status}: ${body?.message || body?.name || 'error'}` };
    return { sent: true, id: body?.id };
  } catch (err) {
    return { sent: false, error: String(err?.message || err) };
  }
}

// ---- layout -------------------------------------------------------------

export function button(href, label) {
  return `<a href="${escapeHtml(href)}" style="display:inline-block;background:${COLORS.purple};color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;line-height:1;padding:14px 22px;border-radius:999px;">${escapeHtml(label)}</a>`;
}

export function shell({ preheader, body, footer }) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>designlang</title></head>
<body style="margin:0;padding:0;background:${COLORS.page};font-family:${FONT};color:${COLORS.ink};">
<span style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${COLORS.page};"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;">
<tr><td style="background:${COLORS.navy};border-radius:22px 22px 0 0;padding:22px 28px;">
<span style="font-size:20px;font-weight:800;letter-spacing:-0.02em;color:#ffffff;">design<span style="color:${COLORS.lime};">lang</span></span>
</td></tr>
<tr><td style="background:${COLORS.card};padding:28px;border-radius:0 0 22px 22px;">
${body}
</td></tr>
<tr><td style="padding:18px 8px;font-size:12px;line-height:1.6;color:${COLORS.muted};text-align:center;">${footer}</td></tr>
</table></td></tr></table></body></html>`;
}

export function chip(text, bg, fg) {
  return `<span style="display:inline-block;background:${bg};color:${fg};font-size:12px;font-weight:700;padding:3px 9px;border-radius:999px;">${escapeHtml(text)}</span>`;
}

const SEVERITY_CHIP = {
  major: [COLORS.navy, '#ffffff'],
  minor: [COLORS.purpleTint, COLORS.purpleInk],
  patch: ['#f2f2f4', COLORS.muted],
};

function severityChip(severity) {
  const [bg, fg] = SEVERITY_CHIP[severity] || SEVERITY_CHIP.patch;
  return chip(severity || 'change', bg, fg);
}

const HEX = /^#[0-9a-f]{6}$/i;

// A value as it should read in the email: a swatch for colours, plain text
// for the rest, long values cut short.
export function formatValue(v) {
  if (v === null || v === undefined || v === '') return { text: 'none', hex: null };
  if (typeof v === 'string' && HEX.test(v)) return { text: v.toLowerCase(), hex: v.toLowerCase() };
  let t = typeof v === 'object' ? JSON.stringify(v) : String(v);
  if (t.length > 60) t = t.slice(0, 57) + '...';
  return { text: t, hex: null };
}

// 48 + 'px' -> '48px'; anything else unchanged.
export function withUnit(v, unit) {
  return unit && typeof v === 'number' ? `${v}${unit}` : v;
}

function valueHtml(v) {
  const { text, hex } = formatValue(v);
  const swatch = hex
    ? `<span style="display:inline-block;width:12px;height:12px;border-radius:4px;background:${hex};border:1px solid ${COLORS.hairline};vertical-align:-1px;margin-right:5px;"></span>`
    : '';
  return `${swatch}<span style="font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px;">${escapeHtml(text)}</span>`;
}

// "colors.role.primary" -> "Colors, role, primary"
export function humanizeKey(key) {
  const s = String(key || '').replace(/[._-]+/g, ' ').trim();
  return s ? s[0].toUpperCase() + s.slice(1) : 'Change';
}

export function hostOf(url) {
  try { return new URL(url).host.replace(/^www\./, ''); } catch { return String(url || '').replace(/^https?:\/\//, '').replace(/\/.*$/, ''); }
}

function changeRow(c) {
  const verb = c.reassigned ? 'reassigned' : c.kind === 'added' ? 'added' : c.kind === 'removed' ? 'removed' : 'changed';
  const v = (x) => valueHtml(withUnit(x, c.unit));
  const detail = c.kind === 'added'
    ? v(c.to)
    : c.kind === 'removed'
      ? v(c.from)
      : `${v(c.from)} <span style="color:${COLORS.muted};">&rarr;</span> ${v(c.to)}`;
  return `<tr><td style="padding:10px 0;border-top:1px solid ${COLORS.hairline};font-size:14px;line-height:1.5;">
<div style="font-weight:700;">${escapeHtml(c.label || humanizeKey(c.key))} <span style="font-weight:400;color:${COLORS.muted};">${verb}</span> ${severityChip(c.severity)}</div>
<div style="margin-top:3px;">${detail}</div></td></tr>`;
}

function monitorSection(item, siteUrl) {
  const { monitor, alert, diffUrl, unsubscribeUrl } = item;
  const s = alert.summary || {};
  const changes = s.changes || [];
  const more = (s.count || changes.length) - changes.length;
  return `<div style="margin:0 0 26px;">
<div style="font-size:13px;font-weight:700;color:${COLORS.muted};margin-bottom:4px;">${escapeHtml(hostOf(monitor.url))}</div>
<div style="font-size:20px;font-weight:800;letter-spacing:-0.02em;line-height:1.25;">${escapeHtml(s.headline || `${s.count || changes.length} design changes`)}</div>
<div style="margin:10px 0 6px;">${severityChip(alert.severity)} ${chip(`drift ${Number(s.score ?? 0).toFixed(1)} / 100`, COLORS.lime, COLORS.navy)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 16px;">${changes.map(changeRow).join('')}</table>
${more > 0 ? `<div style="font-size:13px;color:${COLORS.muted};margin:-8px 0 16px;">and ${more} more in the full diff.</div>` : ''}
${button(diffUrl, 'See the full diff')}
<div style="margin-top:12px;font-size:12px;"><a href="${escapeHtml(unsubscribeUrl)}" style="color:${COLORS.muted};">Stop emails for this monitor</a></div>
</div>`;
}

function footerHtml(siteUrl) {
  return `You get this because you set up a monitor on designlang.<br><a href="${escapeHtml(siteUrl)}/monitors" style="color:${COLORS.muted};">Manage monitors</a> &middot; <a href="${escapeHtml(siteUrl)}/bot" style="color:${COLORS.muted};">About the designlang bot</a>`;
}

// ---- messages -----------------------------------------------------------

/**
 * The daily digest: one email per user for all of their waiting alerts.
 *   items: [{ monitor: { url }, alert: { severity, summary }, diffUrl, unsubscribeUrl }]
 */
export function renderDigestEmail({ items, siteUrl = DEFAULT_SITE }) {
  const hosts = [...new Set(items.map((i) => hostOf(i.monitor.url)))];
  const one = items.length === 1;
  const subject = one
    ? `Design change on ${hosts[0]}`
    : `Design changes on ${hosts.length} sites you monitor`;
  const lead = one
    ? 'A site you monitor changed, and the change held up on three checks over 20 minutes.'
    : `${items.length} sites you monitor changed. Each change held up on three checks over 20 minutes.`;
  const body = `<p style="margin:0 0 22px;font-size:15px;line-height:1.6;color:${COLORS.muted};">${escapeHtml(lead)}</p>
${items.map((i) => monitorSection(i, siteUrl)).join(`<div style="border-top:1px solid ${COLORS.hairline};margin:0 0 26px;"></div>`)}`;
  const html = shell({ preheader: subject, body, footer: footerHtml(siteUrl) });

  const text = [
    lead,
    '',
    ...items.flatMap((i) => {
      const s = i.alert.summary || {};
      return [
        `${hostOf(i.monitor.url)} - ${s.headline || 'design changes'} (${i.alert.severity}, drift ${Number(s.score ?? 0).toFixed(1)}/100)`,
        ...(s.changes || []).map((c) => `  - ${c.label || humanizeKey(c.key)} ${c.reassigned ? 'reassigned' : c.kind}: ${formatValue(withUnit(c.from, c.unit)).text} -> ${formatValue(withUnit(c.to, c.unit)).text}`),
        `  Full diff: ${i.diffUrl}`,
        `  Stop emails for this monitor: ${i.unsubscribeUrl}`,
        '',
      ];
    }),
    `Manage monitors: ${siteUrl}/monitors`,
  ].join('\n');
  return { subject, html, text };
}

function simpleMessage({ subject, heading, paragraphs, cta, siteUrl }) {
  const body = `<div style="font-size:22px;font-weight:800;letter-spacing:-0.02em;line-height:1.25;margin:0 0 14px;">${escapeHtml(heading)}</div>
${paragraphs.map((p) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:${COLORS.ink};">${escapeHtml(p)}</p>`).join('')}
<div style="margin-top:20px;">${button(cta.href, cta.label)}</div>`;
  return {
    subject,
    html: shell({ preheader: paragraphs[0], body, footer: footerHtml(siteUrl) }),
    text: [heading, '', ...paragraphs, '', `${cta.label}: ${cta.href}`].join('\n'),
  };
}

export function renderFailingEmail({ monitor, error, siteUrl = DEFAULT_SITE }) {
  const host = hostOf(monitor.url);
  return simpleMessage({
    subject: `Can't reach ${host}`,
    heading: `We can't reach ${host}`,
    paragraphs: [
      `The last 3 checks of ${monitor.url} failed${error ? ` (${String(error).slice(0, 140)})` : ''}. We'll keep trying at a slower pace and you won't get another email about this unless it recovers and fails again.`,
      'If the site is still failing after 14 days, the monitor pauses itself.',
    ],
    cta: { href: `${siteUrl}/monitors`, label: 'Open your monitors' },
    siteUrl,
  });
}

export function renderQuotaEmail({ siteUrl = DEFAULT_SITE, count = 1 }) {
  return simpleMessage({
    subject: 'Your monitors are paused: out of credits',
    heading: 'Your monitors are paused',
    paragraphs: [
      `You've used this month's credits, so ${count === 1 ? 'your monitor is' : `your ${count} monitors are`} paused. Each scheduled check costs 1 credit.`,
      'They start again by themselves when credits reset on the 1st (UTC).',
    ],
    cta: { href: `${siteUrl}/account`, label: 'See your credits' },
    siteUrl,
  });
}

export function renderPlanEndedEmail({ siteUrl = DEFAULT_SITE, count = 1 }) {
  return simpleMessage({
    subject: 'Your monitors are paused: Pro has ended',
    heading: 'Your monitors are paused',
    paragraphs: [
      `Monitoring is part of the Pro plan, which isn't active on your account now, so ${count === 1 ? 'your monitor is' : `your ${count} monitors are`} paused. Nothing was deleted.`,
      'Resubscribe and switch them back on whenever you like.',
    ],
    cta: { href: `${siteUrl}/pricing`, label: 'See plans' },
    siteUrl,
  });
}

export function renderPausedEmail({ monitor, reason, siteUrl = DEFAULT_SITE }) {
  const host = hostOf(monitor.url);
  return simpleMessage({
    subject: reason ? `Monitor paused: ${host}` : `Monitor paused: ${host} kept failing`,
    heading: `We paused your ${host} monitor`,
    paragraphs: [
      reason || `${monitor.url} has failed every check for 14 days, so we stopped checking it.`,
      'Resume it from the monitors page once this is sorted out.',
    ],
    cta: { href: `${siteUrl}/monitors`, label: 'Open your monitors' },
    siteUrl,
  });
}

export function renderOwnerNotice({ subject, lines }) {
  return { subject, html: `<pre style="font-family:ui-monospace,Menlo,monospace;font-size:13px;">${escapeHtml(lines.join('\n'))}</pre>`, text: lines.join('\n') };
}

// Building blocks for other emails (the weekly report).
export { severityChip, footerHtml, changeRow };
