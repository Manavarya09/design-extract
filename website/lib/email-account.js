// Account emails in the site's navy, purple and lime: welcome, Pro started,
// payment failed, cancelled, credits at 80% and 100%, and the monthly usage
// summary. Every renderer is pure and returns { subject, html, text }; the
// shell, button and colors come from email.js. Covered by email-account.test.js.
//
// The optional kinds (credits_80, usage_summary) take an `unsubscribeUrl` and
// add the link to both the HTML and the text. Transactional ones do not.

import { COLORS, button, chip, escapeHtml, shell } from './email.js';
import { PLAN, FREE_RUNS } from './plan.js';
import { PREFS } from './email-prefs.js';

const DEFAULT_SITE = 'https://designlang.app';

const h = (s) => `<div style="font-size:24px;font-weight:800;letter-spacing:-0.02em;line-height:1.2;margin:0 0 14px;color:${COLORS.ink};">${escapeHtml(s)}</div>`;
const p = (s) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:${COLORS.ink};">${escapeHtml(s)}</p>`;

export function formatDate(iso, { year = true } = {}) {
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return '';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(year && { year: 'numeric' }), timeZone: 'UTC' });
}

function list(items) {
  return `<ul style="margin:0 0 18px;padding:0 0 0 20px;font-size:15px;line-height:1.7;color:${COLORS.ink};">${items.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>`;
}

// A lime panel with one big number and a caption.
function stat(big, caption) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px;"><tr><td style="background:${COLORS.lime};border-radius:18px;padding:18px 20px;">
<div style="font-size:34px;font-weight:800;letter-spacing:-0.03em;line-height:1;color:${COLORS.navy};">${escapeHtml(big)}</div>
<div style="font-size:13px;margin-top:6px;color:${COLORS.navy};">${escapeHtml(caption)}</div></td></tr></table>`;
}

// A meter bar from a percentage (email clients draw tables, not <progress>).
function meter(pct) {
  const w = Math.max(4, Math.min(100, Math.round(pct)));
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px;"><tr><td style="background:${COLORS.purpleTint};border-radius:999px;height:10px;font-size:0;line-height:0;">
<table role="presentation" width="${w}%" cellpadding="0" cellspacing="0"><tr><td style="background:${COLORS.purple};border-radius:999px;height:10px;font-size:0;line-height:0;">&nbsp;</td></tr></table></td></tr></table>`;
}

function footer(siteUrl, { optional } = {}) {
  const links = `<a href="${escapeHtml(siteUrl)}/account" style="color:${COLORS.muted};">Your account</a> &middot; <a href="${escapeHtml(siteUrl)}/account/usage" style="color:${COLORS.muted};">Usage</a>`;
  const why = 'You get this because you have a designlang account.';
  if (!optional) return `${why}<br>${links}`;
  return `${why}<br>${links} &middot; <a href="${escapeHtml(optional.url)}" style="color:${COLORS.muted};">${escapeHtml(optional.label)}</a>`;
}

function compose({ subject, preheader, heading, paragraphs = [], extra = '', textExtra = [], cta, siteUrl, unsubscribe }) {
  const optional = unsubscribe ? { url: unsubscribe.url, label: unsubscribe.label } : null;
  const body = `${h(heading)}${paragraphs.map(p).join('')}${extra}<div style="margin-top:20px;">${button(cta.href, cta.label)}</div>`;
  const text = [
    heading, '', ...paragraphs, ...(textExtra.length ? ['', ...textExtra] : []), '', `${cta.label}: ${cta.href}`,
    '', '--', 'You get this because you have a designlang account.', `Your account: ${siteUrl}/account`,
    ...(optional ? [`${optional.label}: ${optional.url}`] : []),
  ].join('\n');
  return { subject, html: shell({ preheader: preheader || paragraphs[0] || subject, body, footer: footer(siteUrl, { optional }) }), text };
}

function unsub(pref, url) {
  return url ? { url, label: `Unsubscribe: ${PREFS[pref]}` } : null;
}

// ---- messages -----------------------------------------------------------

export function renderWelcomeEmail({ siteUrl = DEFAULT_SITE } = {}) {
  const steps = ['Read your first site', 'Save it as a project', 'Connect your AI editor or a monitor'];
  return compose({
    subject: 'Welcome to designlang',
    heading: 'You are in. Read a site.',
    paragraphs: [
      `You have ${FREE_RUNS} free runs on designlang.app. Paste any address and get its colors, type, spacing and motion as a design system you can use.`,
      'Three things worth doing first:',
    ],
    extra: `<ol style="margin:0 0 18px;padding:0 0 0 20px;font-size:15px;line-height:1.7;color:${COLORS.ink};">${steps.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ol>`
      + `<p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:${COLORS.muted};">The CLI stays free: <code>npx designlang stripe.com</code></p>`,
    textExtra: steps.map((s, i) => `${i + 1}. ${s}`).concat(['', 'The CLI stays free: npx designlang stripe.com']),
    cta: { href: `${siteUrl}/dashboard`, label: 'Open your dashboard' },
    siteUrl,
  });
}

export function renderProStartedEmail({ interval = 'month', renewsAt, siteUrl = DEFAULT_SITE } = {}) {
  const price = interval === 'year' ? `${PLAN.yearlyPrice} a year` : `${PLAN.price} a month`;
  const renews = renewsAt ? ` It renews on ${formatDate(renewsAt)}.` : '';
  return compose({
    subject: `You are on ${PLAN.name}`,
    heading: `${PLAN.name} is on. Thank you.`,
    paragraphs: [`Your subscription is ${price}.${renews} Here is what you get:`],
    extra: list(PLAN.perks),
    textExtra: PLAN.perks.map((x) => `- ${x}`),
    cta: { href: `${siteUrl}/dashboard`, label: 'Open your dashboard' },
    siteUrl,
  });
}

export function renderPaymentFailedEmail({ siteUrl = DEFAULT_SITE } = {}) {
  return compose({
    subject: 'Your designlang payment did not go through',
    heading: 'Your payment did not go through',
    paragraphs: [
      `We could not take the payment for ${PLAN.name}, so it is on hold. Nothing was deleted: your projects, snapshots and monitors are safe.`,
      'Update your card from your account page and it switches back on. Your monitors resume by themselves.',
    ],
    cta: { href: `${siteUrl}/account`, label: 'Update your card' },
    siteUrl,
  });
}

export function renderCancelledEmail({ endsAt, siteUrl = DEFAULT_SITE } = {}) {
  const end = endsAt ? formatDate(endsAt) : null;
  return compose({
    subject: end ? `${PLAN.name} cancelled, you keep it until ${end}` : `${PLAN.name} cancelled`,
    heading: `Your ${PLAN.name} plan is cancelled`,
    paragraphs: [
      end ? `You keep ${PLAN.name} until ${end}. After that your account moves to Free. Your projects and snapshots stay, and the CLI is free as always.` : `Your account moves to Free. Your projects and snapshots stay, and the CLI is free as always.`,
      'Changed your mind? You can subscribe again whenever you like.',
    ],
    cta: { href: `${siteUrl}/pricing`, label: 'See plans' },
    siteUrl,
  });
}

// level: 80 or 100. used/limit are credits; resetsAt is an ISO date.
export function renderCreditsEmail({ level = 80, used, limit, resetsAt, unsubscribeUrl, siteUrl = DEFAULT_SITE } = {}) {
  const reset = resetsAt ? formatDate(resetsAt, { year: false }) : 'the 1st (UTC)';
  const full = level >= 100;
  const pct = limit ? (used / limit) * 100 : 0;
  return compose({
    subject: full ? 'You are out of credits for this month' : `You have used ${Math.round(pct)}% of this month's credits`,
    heading: full ? 'You are out of credits this month' : 'Most of this month’s credits are used',
    paragraphs: full
      ? [`All ${limit} credits are used. Credits reset on ${reset}. Until then website runs and scheduled monitor checks wait, and the CLI is free to run: npx designlang <site>.`]
      : [`${used} of ${limit} credits are used, and they reset on ${reset}. A monitor check costs 1 credit, so it is worth a look if you have monitors running.`],
    extra: stat(`${used} of ${limit}`, full ? 'credits used' : `credits used, ${Math.max(limit - used, 0)} left`) + meter(pct),
    textExtra: [`${used} of ${limit} credits used.`],
    cta: { href: `${siteUrl}/account/usage`, label: 'See your usage' },
    siteUrl,
    unsubscribe: full ? null : unsub('credit_warning', unsubscribeUrl),
  });
}

const TOOL = { extract: 'Reading sites', motion: 'Motion reads', studio: 'Studio' };
const SOURCE = { web: 'Website', monitor: 'Monitors', api: 'API' };

function breakdownTable(rows) {
  const total = rows.reduce((n, r) => n + r.units, 0) || 1;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px;">${rows.map((r) => `<tr>
<td style="padding:9px 0;border-top:1px solid ${COLORS.hairline};font-size:14px;color:${COLORS.ink};">${escapeHtml(r.label)}</td>
<td align="right" style="padding:9px 0;border-top:1px solid ${COLORS.hairline};font-size:14px;color:${COLORS.muted};">${r.units} ${r.units === 1 ? 'credit' : 'credits'} ${chip(`${Math.round((r.units / total) * 100)}%`, COLORS.purpleTint, COLORS.purpleInk)}</td></tr>`).join('')}</table>`;
}

// month: 'October 2026'. byTool / bySource: [{ key, units }].
export function renderUsageSummaryEmail({ month, used, limit, runs, byTool = [], bySource = [], unsubscribeUrl, siteUrl = DEFAULT_SITE } = {}) {
  const tools = byTool.map((r) => ({ label: TOOL[r.key] || r.key, units: r.units }));
  const sources = bySource.map((r) => ({ label: SOURCE[r.key] || r.key, units: r.units }));
  const pct = limit ? (used / limit) * 100 : 0;
  return compose({
    subject: `Your designlang usage for ${month}`,
    heading: `Your ${month} in designlang`,
    paragraphs: [`You ran ${runs} ${runs === 1 ? 'job' : 'jobs'} and used ${used} of ${limit} credits. Here is where they went.`],
    extra: stat(`${used} of ${limit}`, `credits used in ${month}`) + meter(pct)
      + (tools.length ? `<div style="font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:${COLORS.muted};margin:0 0 4px;">By feature</div>${breakdownTable(tools)}` : '')
      + (sources.length ? `<div style="font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:${COLORS.muted};margin:0 0 4px;">By source</div>${breakdownTable(sources)}` : ''),
    textExtra: [
      `${used} of ${limit} credits used.`,
      ...(tools.length ? ['By feature:', ...tools.map((r) => `  ${r.label}: ${r.units}`)] : []),
      ...(sources.length ? ['By source:', ...sources.map((r) => `  ${r.label}: ${r.units}`)] : []),
    ],
    cta: { href: `${siteUrl}/account/usage`, label: 'Open your usage' },
    siteUrl,
    unsubscribe: unsub('usage_summary', unsubscribeUrl),
  });
}
