// The weekly report as an email, in the same look as the alert digest.

import { COLORS, escapeHtml, formatValue, humanizeKey, shell, button, chip, changeRow, footerHtml } from '../email.js';

const DEFAULT_SITE = 'https://designlang.app';
const TREND_CHIP = { up: ['#fde7e4', '#b42318'], down: [COLORS.lime, COLORS.navy], flat: ['#f2f2f4', COLORS.muted] };

function siteSection(s) {
  const [bg, fg] = TREND_CHIP[s.trend] || TREND_CHIP.flat;
  const rows = s.topChanges.map((c) => changeRow({ ...c, label: c.label || humanizeKey(c.key) })).join('');
  const unreachable = s.checks > 0 && s.failed >= s.checks;
  return `<div style="margin:0 0 26px;">
<div style="font-size:18px;font-weight:800;letter-spacing:-0.02em;">${escapeHtml(s.host)}</div>
<div style="margin:8px 0;">${chip(s.latest == null ? 'no score yet' : `drift ${s.latest.toFixed(1)} / 100`, COLORS.lime, COLORS.navy)} ${chip(s.trendLabel, bg, fg)}
<span style="font-family:ui-monospace,Menlo,Consolas,monospace;font-size:15px;letter-spacing:1px;color:${COLORS.purpleInk};margin-left:6px;">${escapeHtml(s.spark)}</span></div>
${rows
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 12px;">${rows}</table>`
    : `<div style="font-size:14px;color:${COLORS.muted};margin:4px 0 12px;">${unreachable ? 'We could not reach this site all week.' : 'No confirmed changes.'}</div>`}
${s.diffUrl ? `<a href="${escapeHtml(s.diffUrl)}" style="font-size:14px;font-weight:700;color:${COLORS.purpleInk};">See the full diff</a>` : ''}
</div>`;
}

export function renderWeeklyEmail({ report, siteUrl = DEFAULT_SITE }) {
  const n = report.sites.length;
  const t = report.totals;
  const lead = t.changes
    ? `${t.changes} confirmed change${t.changes === 1 ? '' : 's'} across ${t.sitesChanged} of your ${n} monitored site${n === 1 ? '' : 's'}.`
    : `Nothing changed on your ${n} monitored site${n === 1 ? '' : 's'} this week.`;
  const subject = t.changes ? `Weekly design report: ${t.changes} change${t.changes === 1 ? '' : 's'}` : 'Weekly design report: all quiet';
  const body = `<div style="font-size:13px;font-weight:700;color:${COLORS.muted};margin-bottom:4px;">${escapeHtml(report.weekLabel)}</div>
<p style="margin:0 0 22px;font-size:15px;line-height:1.6;color:${COLORS.ink};">${escapeHtml(lead)}</p>
${report.sites.map(siteSection).join(`<div style="border-top:1px solid ${COLORS.hairline};margin:0 0 26px;"></div>`)}
${button(`${siteUrl}/monitors`, 'Open your monitors')}`;
  const html = shell({
    preheader: lead,
    body,
    footer: `${footerHtml(siteUrl)}<br><a href="${escapeHtml(siteUrl)}/integrations" style="color:${COLORS.muted};">Report settings</a>`,
  });
  const text = [
    `Weekly design report, ${report.weekLabel}`,
    '',
    lead,
    '',
    ...report.sites.flatMap((s) => [
      `${s.host}: drift ${s.latest == null ? 'n/a' : s.latest.toFixed(1)} (${s.trendLabel}) ${s.spark}`,
      ...(s.topChanges.length
        ? s.topChanges.map((c) => `  - ${c.label || humanizeKey(c.key)} ${c.kind}: ${formatValue(c.from).text} -> ${formatValue(c.to).text}`)
        : ['  No confirmed changes.']),
      ...(s.diffUrl ? [`  Full diff: ${s.diffUrl}`] : []),
      '',
    ]),
    `Monitors: ${siteUrl}/monitors`,
  ].join('\n');
  return { subject, html, text };
}
