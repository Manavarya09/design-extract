// The brief and the instant alert as email (HTML + text) and Slack Block Kit.
// Pure, snapshot-tested in intel-render.test.js. The email follows the site's
// look (navy header, purple button, lime accent) unless an Agency brand is
// set, in which case the header, button and footer are the agency's.

import { COLORS, escapeHtml as e } from '../email.js';
import { esc as s } from '../integrations/slack.js';
import { briefUrl } from './brief.js';

const FONT = "-apple-system, 'Segoe UI', Helvetica, Arial, sans-serif";
const SEV = { high: ['High', COLORS.navy, '#ffffff'], medium: ['Medium', COLORS.purpleTint, COLORS.purpleInk], low: ['Low', '#f2f2f4', COLORS.muted] };
const CAT = { pricing: 'Pricing', launch: 'Launch', content: 'Positioning', design: 'Design', tech: 'Tech' };
const HEX = /^#[0-9a-f]{6}$/i;

const fmtDay = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
export const weekRange = (period) => `${fmtDay(period.from)} to ${fmtDay(period.to)}`;

function theme(branding) {
  const b = branding && branding.name ? branding : null;
  return {
    header: b && HEX.test(b.primary_color) ? b.primary_color : COLORS.navy,
    accent: b && HEX.test(b.accent_color) ? b.accent_color : COLORS.purple,
    brand: b,
  };
}

function chip(text, bg, fg) {
  return `<span style="display:inline-block;background:${bg};color:${fg};font-size:11px;font-weight:700;letter-spacing:0.02em;padding:3px 9px;border-radius:999px;">${e(text)}</span>`;
}
const sevChip = (sev) => { const [t, bg, fg] = SEV[sev] || SEV.low; return chip(t, bg, fg); };

function brandedShell({ preheader, body, footer, branding }) {
  const t = theme(branding);
  const mark = t.brand
    ? (t.brand.logo ? `<img src="${e(t.brand.logo)}" alt="${e(t.brand.name)}" height="28" style="display:block;height:28px;max-width:200px;">` : `<span style="font-size:20px;font-weight:800;color:#ffffff;">${e(t.brand.name)}</span>`)
    : `<span style="font-size:20px;font-weight:800;letter-spacing:-0.02em;color:#ffffff;">design<span style="color:${COLORS.lime};">lang</span></span>`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${e(preheader)}</title></head>
<body style="margin:0;padding:0;background:${COLORS.page};font-family:${FONT};color:${COLORS.ink};">
<span style="display:none;max-height:0;overflow:hidden;opacity:0;">${e(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${COLORS.page};"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;">
<tr><td style="background:${t.header};border-radius:22px 22px 0 0;padding:22px 28px;">${mark}</td></tr>
<tr><td style="background:${COLORS.card};padding:28px;border-radius:0 0 22px 22px;">
${body}
</td></tr>
<tr><td style="padding:18px 8px;font-size:12px;line-height:1.6;color:${COLORS.muted};text-align:center;">${footer}</td></tr>
</table></td></tr></table></body></html>`;
}

function button(href, label, color) {
  return `<a href="${e(href)}" style="display:inline-block;background:${color};color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;line-height:1;padding:14px 22px;border-radius:999px;">${e(label)}</a>`;
}

function shotsRow(item, shotUrl) {
  if (!shotUrl || !(item.shots?.before || item.shots?.after)) return '';
  const cell = (side, label) => item.shots?.[side]
    ? `<td width="50%" valign="top" style="padding:${side === 'before' ? '0 6px 0 0' : '0 0 0 6px'};"><div style="font-size:11px;font-weight:700;color:${COLORS.muted};text-transform:uppercase;letter-spacing:0.06em;margin:0 0 6px;">${label}</div><img src="${e(shotUrl(item.change_id, side))}" alt="${e(`${item.competitor.name}, ${label.toLowerCase()}`)}" width="270" style="display:block;width:100%;max-width:270px;height:auto;border-radius:12px;border:1px solid ${COLORS.hairline};"></td>`
    : `<td width="50%"></td>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:14px 0 0;"><tr>${cell('before', 'Before')}${cell('after', 'After')}</tr></table>`;
}

function leadHtml(item, i, shotUrl) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 14px;background:#f7f7f9;border-radius:18px;"><tr><td style="padding:18px 20px;">
<div style="margin:0 0 8px;"><span style="font-size:13px;font-weight:800;color:${COLORS.purpleInk};margin-right:8px;">${i + 1}</span>${sevChip(item.severity)} <span style="font-size:12px;font-weight:700;color:${COLORS.muted};margin-left:4px;">${e(item.competitor.name)} · ${e(CAT[item.category] || item.category)}</span></div>
<p style="margin:0 0 6px;font-size:17px;line-height:1.4;font-weight:700;color:${COLORS.ink};">${e(item.what)}</p>
${item.why ? `<p style="margin:0;font-size:14px;line-height:1.55;color:${COLORS.muted};">${e(item.why)}</p>` : ''}
${shotsRow(item, shotUrl)}
</td></tr></table>`;
}

function sectionHtml(sec) {
  const rows = sec.changes.slice(0, 6).map((c) => `<tr><td valign="top" style="padding:5px 8px 5px 0;width:64px;">${sevChip(c.severity)}</td><td style="padding:5px 0;font-size:14px;line-height:1.5;color:${COLORS.ink};">${e(c.line)}</td></tr>`).join('');
  const extra = Math.max(0, sec.changes.length - 6) + (sec.more || 0);
  const more = extra ? `<p style="margin:6px 0 0;font-size:12px;color:${COLORS.muted};">and ${extra} more on the brief page</p>` : '';
  return `<div style="border-top:1px solid ${COLORS.hairline};padding:16px 0 4px;">
<p style="margin:0 0 6px;font-size:15px;font-weight:800;color:${COLORS.ink};">${e(sec.competitor.name)}${sec.competitor.own ? ' <span style="font-weight:600;color:' + COLORS.muted + ';">(your site)</span>' : ''} <span style="font-weight:600;font-size:12px;color:${COLORS.muted};">${e(sec.competitor.host)}</span></p>
${rows ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table>${more}` : `<p style="margin:0;font-size:14px;color:${COLORS.muted};">No confirmed changes this week.</p>`}
</div>`;
}

/**
 * The Monday email.
 *   brief      finishBrief() output
 *   shotUrl    (changeId, side) => url, or null to leave screenshots out
 */
export function renderBriefEmail({ brief, siteUrl, shotUrl = null, manageUrl, unsubscribeUrl = null }) {
  const t = theme(brief.branding);
  const url = briefUrl(siteUrl, brief.id);
  const st = brief.stats;
  const subject = brief.lead.length
    ? `${brief.lead[0].competitor.name}: ${brief.lead[0].what.replace(new RegExp(`^${brief.lead[0].competitor.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s+`), '').replace(/\.$/, '')}${brief.lead.length > 1 ? ` (+${brief.lead.length - 1} more)` : ''}`
    : `Your market was quiet this week`;
  const statLine = `${st.changes} confirmed change${st.changes === 1 ? '' : 's'} across ${st.competitors} competitor${st.competitors === 1 ? '' : 's'}${st.high ? `, ${st.high} high` : ''}`;
  const trends = brief.trends.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 18px;background:#eafab8;border-radius:16px;"><tr><td style="padding:14px 18px;"><p style="margin:0 0 6px;font-size:11px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:${COLORS.ink};">Market trend</p>${brief.trends.slice(0, 3).map((x) => `<p style="margin:0 0 4px;font-size:15px;line-height:1.45;font-weight:700;color:${COLORS.ink};">${e(x.text)}</p>`).join('')}</td></tr></table>`
    : '';
  const body = `
<p style="margin:0 0 4px;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${COLORS.purpleInk};">${e(brief.watchlist.name)} · ${e(weekRange(brief.period))}</p>
<h1 style="margin:0 0 8px;font-size:26px;line-height:1.2;letter-spacing:-0.02em;color:${COLORS.ink};">${e(brief.title)}</h1>
<p style="margin:0 0 20px;font-size:15px;color:${COLORS.muted};">${e(statLine)}.</p>
${trends}
${brief.lead.length ? brief.lead.map((it, i) => leadHtml(it, i, shotUrl)).join('\n') : `<p style="margin:0 0 18px;font-size:15px;">Nothing important moved this week. We will keep watching.</p>`}
<p style="margin:22px 0 8px;font-size:13px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:${COLORS.muted};">By competitor</p>
${brief.sections.map(sectionHtml).join('\n')}
<p style="margin:26px 0 0;">${button(url, 'Open the full brief', t.accent)}</p>`;
  const credit = !t.brand || t.brand.show_credit ? 'Made with designlang Market Intel.' : '';
  const footer = [
    t.brand?.footer ? e(t.brand.footer) : null,
    credit ? e(credit) : null,
    manageUrl ? `<a href="${e(manageUrl)}" style="color:${COLORS.muted};">Manage briefs</a>` : null,
    unsubscribeUrl ? `<a href="${e(unsubscribeUrl)}" style="color:${COLORS.muted};">Unsubscribe</a>` : null,
  ].filter(Boolean).join(' · ');

  const text = [
    `${brief.title}`,
    `${brief.watchlist.name}, ${weekRange(brief.period)}. ${statLine}.`,
    '',
    ...brief.trends.slice(0, 3).map((x) => `Trend: ${x.text}`),
    ...(brief.trends.length ? [''] : []),
    ...brief.lead.flatMap((it, i) => [`${i + 1}. [${(SEV[it.severity] || SEV.low)[0]}] ${it.what}`, ...(it.why ? [`   ${it.why}`] : []), '']),
    'By competitor',
    ...brief.sections.flatMap((sec) => [`- ${sec.competitor.name}${sec.competitor.own ? ' (your site)' : ''}: ${sec.count ? `${sec.count} change${sec.count === 1 ? '' : 's'}` : 'no confirmed changes'}`, ...sec.changes.slice(0, 6).map((c) => `    ${c.line}`)]),
    '',
    `Full brief: ${url}`,
    ...(manageUrl ? [`Manage: ${manageUrl}`] : []),
    ...(unsubscribeUrl ? [`Unsubscribe: ${unsubscribeUrl}`] : []),
  ].join('\n');
  return { subject: subject.slice(0, 140), html: brandedShell({ preheader: statLine, body, footer, branding: brief.branding }), text };
}

/** One high-severity change, sent within hours instead of waiting for Monday. */
export function renderInstantEmail({ change, competitor, what, why, siteUrl, profileUrl, shotUrl = null, branding = null, manageUrl }) {
  const t = theme(branding);
  const item = { ...change, change_id: change.id, competitor, what, why, shots: change.shots || {} };
  const body = `
<p style="margin:0 0 4px;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${COLORS.purpleInk};">Instant alert · ${e(competitor.name)}</p>
<h1 style="margin:0 0 12px;font-size:23px;line-height:1.25;letter-spacing:-0.02em;color:${COLORS.ink};">${e(what)}</h1>
${why ? `<p style="margin:0 0 6px;font-size:15px;line-height:1.55;color:${COLORS.muted};">${e(why)}</p>` : ''}
${shotsRow(item, shotUrl)}
<p style="margin:22px 0 0;">${button(profileUrl || siteUrl, `See ${competitor.name}'s timeline`, t.accent)}</p>`;
  const footer = [manageUrl ? `<a href="${e(manageUrl)}" style="color:${COLORS.muted};">Change alert settings</a>` : null, !t.brand || t.brand.show_credit ? 'designlang Market Intel' : null].filter(Boolean).join(' · ');
  return {
    subject: what.slice(0, 140),
    html: brandedShell({ preheader: what, body, footer, branding }),
    text: [what, ...(why ? ['', why] : []), '', `Timeline: ${profileUrl || siteUrl}`, ...(manageUrl ? [`Settings: ${manageUrl}`] : [])].join('\n'),
  };
}

// ---- Slack --------------------------------------------------------------------

const cut = (x, n) => (x.length > n ? `${x.slice(0, n - 1)}…` : x);
const SLACK_SEV = { high: ':red_circle: High', medium: ':large_purple_circle: Medium', low: ':white_circle: Low' };
const okUrl = (u) => /^https:\/\/[^\s<>|]+$/.test(String(u || ''));

export function buildBriefSlack({ brief, siteUrl, shotUrl = null }) {
  const url = briefUrl(siteUrl, brief.id);
  const st = brief.stats;
  const blocks = [
    { type: 'header', text: { type: 'plain_text', text: cut(`What changed in your market: ${weekRange(brief.period)}`, 150), emoji: false } },
    { type: 'context', elements: [{ type: 'mrkdwn', text: s(`${brief.watchlist.name} · ${st.changes} confirmed change${st.changes === 1 ? '' : 's'} across ${st.competitors} competitor${st.competitors === 1 ? '' : 's'}${st.high ? ` · ${st.high} high` : ''}`) }] },
  ];
  if (brief.trends.length) blocks.push({ type: 'section', text: { type: 'mrkdwn', text: cut(brief.trends.slice(0, 3).map((x) => `:chart_with_upwards_trend: *${s(x.text)}*`).join('\n'), 2900) } });
  brief.lead.forEach((it, i) => {
    blocks.push({ type: 'divider' });
    const sec = { type: 'section', text: { type: 'mrkdwn', text: cut(`*${i + 1}. ${s(it.what)}*\n${it.why ? s(it.why) : ''}`, 2900) } };
    if (shotUrl && it.shots?.after) {
      const img = shotUrl(it.change_id, 'after');
      if (okUrl(img)) sec.accessory = { type: 'image', image_url: img, alt_text: cut(`${it.competitor.name}, after`, 200) };
    }
    blocks.push(sec);
    blocks.push({ type: 'context', elements: [{ type: 'mrkdwn', text: `${SLACK_SEV[it.severity] || SLACK_SEV.low}  ·  ${s(it.competitor.name)}  ·  ${s(CAT[it.category] || it.category)}  ·  confidence ${Math.round((it.confidence || 0) * 100)}%` }] });
  });
  const quiet = brief.sections.filter((x) => !x.count).map((x) => x.competitor.name);
  const busy = brief.sections.filter((x) => x.count).map((x) => `*${s(x.competitor.name)}* ${x.count} change${x.count === 1 ? '' : 's'}${x.high ? ` (${x.high} high)` : ''}`);
  if (busy.length || quiet.length) {
    blocks.push({ type: 'divider' });
    blocks.push({ type: 'section', text: { type: 'mrkdwn', text: cut([...busy, ...(quiet.length ? [`_Quiet: ${s(quiet.join(', '))}_`] : [])].join('\n'), 2900) } });
  }
  if (okUrl(url)) blocks.push({ type: 'actions', elements: [{ type: 'button', text: { type: 'plain_text', text: 'Open the full brief' }, url, style: 'primary' }] });
  return { text: s(`What changed in your market this week: ${brief.lead[0]?.what || 'a quiet week'}`), blocks: blocks.slice(0, 50) };
}

export function buildInstantSlack({ change, competitor, what, why, profileUrl, shotUrl = null }) {
  const sec = { type: 'section', text: { type: 'mrkdwn', text: cut(`*${s(what)}*${why ? `\n${s(why)}` : ''}`, 2900) } };
  if (shotUrl && change.shots?.after) {
    const img = shotUrl(change.id, 'after');
    if (okUrl(img)) sec.accessory = { type: 'image', image_url: img, alt_text: cut(`${competitor.name}, after`, 200) };
  }
  const blocks = [
    { type: 'header', text: { type: 'plain_text', text: cut(`${competitor.name}: instant alert`, 150), emoji: false } },
    sec,
    { type: 'context', elements: [{ type: 'mrkdwn', text: `${SLACK_SEV[change.severity] || SLACK_SEV.low}  ·  ${s(CAT[change.category] || change.category)}  ·  seen on ${(change.confirmations || 0) + 1} separate checks` }] },
  ];
  if (okUrl(profileUrl)) blocks.push({ type: 'actions', elements: [{ type: 'button', text: { type: 'plain_text', text: 'See the timeline' }, url: profileUrl }] });
  return { text: s(what), blocks };
}
