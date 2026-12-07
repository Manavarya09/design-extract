// The weekly Competitor Watch email: who changed what, and how each rival sits
// against you. Rendering is pure ({ subject, html, text }), built on the same
// shell and colours as the monitor emails in lib/email.js. Sending is the
// worker's job (worker/compete.mjs).

import { createHmac, timingSafeEqual } from 'node:crypto';
import { COLORS, button, chip, escapeHtml, formatValue, shell } from '../email.js';

const DEFAULT_SITE = 'https://designlang.app';

// ---- unsubscribe (HMAC of the group id, like the monitor links) -----------

function sign(secret, groupId) {
  return createHmac('sha256', secret).update(`compete-unsubscribe:${groupId}`).digest('base64url');
}

export function digestToken(groupId, secret) {
  if (!secret) throw new Error('WORKER_HMAC_SECRET is not set');
  return sign(secret, groupId);
}

export function verifyDigestToken(groupId, token, secret) {
  if (!secret || !groupId || !token) return false;
  const a = Buffer.from(sign(secret, groupId));
  const b = Buffer.from(String(token));
  return a.length === b.length && timingSafeEqual(a, b);
}

export function digestUnsubscribeUrl(apiBase, groupId, secret) {
  const base = String(apiBase || 'https://api.designlang.app').replace(/\/$/, '');
  return `${base}/api/compete/unsubscribe?g=${encodeURIComponent(groupId)}&t=${digestToken(groupId, secret)}`;
}

export function compareUrl(siteUrl, groupId) {
  return `${String(siteUrl || DEFAULT_SITE).replace(/\/$/, '')}/compete?id=${encodeURIComponent(groupId)}`;
}

// ---- when to send ---------------------------------------------------------

// Worth an email once at least two sites have been read: your own and one
// rival. Until then the group is still waiting for its first checks.
export function digestReady(comparison) {
  return (comparison?.rows || []).filter((r) => r.ready).length >= 2;
}

// ---- rendering --------------------------------------------------------------

const BAND_WORDS = { close: 'close to yours', similar: 'similar', distinct: 'distinct' };

function swatch(hex) {
  return `<span style="display:inline-block;width:12px;height:12px;border-radius:4px;background:${escapeHtml(hex)};border:1px solid ${COLORS.hairline};vertical-align:-1px;margin-right:5px;"></span>`;
}

function valueHtml(v) {
  const { text, hex } = formatValue(v);
  return `${hex ? swatch(hex) : ''}<span style="font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px;">${escapeHtml(text)}</span>`;
}

function deltaText(n) {
  if (n == null) return '';
  if (n === 0) return 'same as you';
  return `${n > 0 ? '+' : ''}${n} vs you`;
}

function changeLine(c) {
  const verb = c.kind === 'added' ? 'added' : c.kind === 'removed' ? 'removed' : 'changed';
  const detail = c.kind === 'added' ? valueHtml(c.to)
    : c.kind === 'removed' ? valueHtml(c.from)
      : `${valueHtml(c.from)} <span style="color:${COLORS.muted};">&rarr;</span> ${valueHtml(c.to)}`;
  return `<div style="padding:6px 0;border-top:1px solid ${COLORS.hairline};font-size:14px;line-height:1.5;"><strong>${escapeHtml(c.label)}</strong> <span style="color:${COLORS.muted};">${verb}</span><br>${detail}</div>`;
}

function changeText(c) {
  const show = (v) => formatValue(v).text;
  return c.kind === 'added' ? `${c.label} added: ${show(c.to)}`
    : c.kind === 'removed' ? `${c.label} removed: ${show(c.from)}`
      : `${c.label} changed: ${show(c.from)} -> ${show(c.to)}`;
}

/**
 * comparison  buildComparison() output
 * group       { id, name }
 */
export function renderCompeteDigest({ group, comparison, siteUrl = DEFAULT_SITE, unsubscribeUrl }) {
  const open = compareUrl(siteUrl, group.id);
  const rows = comparison.rows;
  const hostOf = new Map(rows.map((r) => [r.id, r.host]));
  const moved = comparison.movers;
  const top = moved[0] || null;
  const firstWeek = comparison.changes.every((c) => c.change.baseline || c.change.empty);

  const subject = top
    ? `${hostOf.get(top.id)} moved most this week (${group.name})`
    : firstWeek ? `Your competitor watch is set up (${group.name})` : `Nothing moved this week (${group.name})`;
  const lead = top
    ? `${moved.length} of ${rows.length} sites changed their design this week.`
    : firstWeek
      ? 'This is the first reading. From next week you will see what each site changed.'
      : 'No site in this group changed its design this week.';

  const mine = rows.find((r) => r.role === 'mine');
  const rivalRows = rows.filter((r) => r.role !== 'mine');

  const table = rivalRows.map((r) => {
    const v = r.vsMine;
    const dist = v?.paletteDistance != null ? `${v.paletteDistance} dE, ${BAND_WORDS[v.band] || ''}` : r.ready ? 'n/a' : 'waiting for first check';
    const a11y = r.summary?.a11y != null ? `${r.summary.a11y}${v?.a11yDelta != null ? ` (${deltaText(v.a11yDelta)})` : ''}` : 'n/a';
    const swatches = (r.summary?.palette || []).slice(0, 5).map((c) => swatch(c.hex)).join('');
    return `<tr><td style="padding:10px 0;border-top:1px solid ${COLORS.hairline};font-size:14px;line-height:1.5;">
<div style="font-weight:700;">${escapeHtml(r.host)}</div>
<div style="margin:2px 0;">${swatches}</div>
<div style="color:${COLORS.muted};">Palette ${escapeHtml(dist)}. Accessibility score ${escapeHtml(a11y)}.</div></td></tr>`;
  }).join('');

  const mineLine = mine?.summary
    ? `<p style="margin:0 0 14px;font-size:14px;color:${COLORS.muted};">Your site, ${escapeHtml(mine.host)}: accessibility ${mine.summary.a11y ?? 'n/a'}, ${mine.summary.fontBody ? `body font ${escapeHtml(mine.summary.fontBody)}` : 'no body font found'}.</p>`
    : '';

  const changed = comparison.changes.filter((c) => c.change.count > 0);
  const changesHtml = changed.map((c) => `<div style="margin:0 0 20px;">
<div style="font-size:16px;font-weight:800;letter-spacing:-0.01em;margin-bottom:4px;">${escapeHtml(c.host)} ${chip(c.change.severity, c.change.severity === 'major' ? COLORS.navy : COLORS.purpleTint, c.change.severity === 'major' ? '#ffffff' : COLORS.purpleInk)} ${chip(`drift ${Number(c.change.score).toFixed(1)} / 100`, COLORS.lime, COLORS.navy)}</div>
${c.change.top.slice(0, 3).map(changeLine).join('')}
${c.change.count > 3 ? `<div style="font-size:13px;color:${COLORS.muted};padding-top:4px;">and ${c.change.count - 3} more on the comparison page.</div>` : ''}
</div>`).join('');

  const body = `<div style="font-size:22px;font-weight:800;letter-spacing:-0.02em;line-height:1.25;margin:0 0 8px;">${escapeHtml(group.name)}</div>
<p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:${COLORS.muted};">${escapeHtml(lead)}</p>
${changed.length ? `<div style="font-size:13px;font-weight:700;color:${COLORS.muted};margin-bottom:8px;">WHO CHANGED WHAT</div>${changesHtml}` : ''}
<div style="font-size:13px;font-weight:700;color:${COLORS.muted};margin:6px 0 4px;">HOW THEY SIT AGAINST YOU</div>
${mineLine}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 22px;">${table}</table>
${button(open, 'Open the comparison')}`;

  const footer = `You get this once a week because you set up a competitor watch on designlang.<br>
${unsubscribeUrl ? `<a href="${escapeHtml(unsubscribeUrl)}" style="color:${COLORS.muted};">Stop this weekly email</a> &middot; ` : ''}<a href="${escapeHtml(siteUrl.replace(/\/$/, ''))}/compete" style="color:${COLORS.muted};">Manage watch groups</a>`;

  const text = [
    `${group.name}`,
    lead,
    '',
    ...(changed.length ? ['WHO CHANGED WHAT', ...changed.flatMap((c) => [
      `${c.host} (${c.change.severity}, drift ${Number(c.change.score).toFixed(1)}/100)`,
      ...c.change.top.slice(0, 3).map((t) => `  - ${changeText(t)}`),
      ...(c.change.count > 3 ? [`  - and ${c.change.count - 3} more`] : []),
    ]), ''] : []),
    'HOW THEY SIT AGAINST YOU',
    ...rivalRows.map((r) => {
      const v = r.vsMine;
      return `${r.host}: palette ${v?.paletteDistance != null ? `${v.paletteDistance} dE (${BAND_WORDS[v.band]})` : 'n/a'}, accessibility ${r.summary?.a11y ?? 'n/a'}${v?.a11yDelta != null ? ` (${deltaText(v.a11yDelta)})` : ''}`;
    }),
    '',
    `Open the comparison: ${open}`,
    ...(unsubscribeUrl ? [`Stop this weekly email: ${unsubscribeUrl}`] : []),
  ].join('\n');

  return { subject, html: shell({ preheader: lead, body, footer }), text };
}

// For a one-click unsubscribe header (RFC 8058).
export function digestHeaders(unsubscribeUrl) {
  return unsubscribeUrl ? { 'List-Unsubscribe': `<${unsubscribeUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } : undefined;
}
