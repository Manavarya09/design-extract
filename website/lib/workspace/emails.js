// The two emails workspaces send: an invite, and a mention in a comment.
// Same look as the monitor emails (lib/email.js); sent through sendEmail, which
// logs instead of sending when RESEND_API_KEY is not set.

import { COLORS, button, escapeHtml, shell } from '../email.js';
import { ROLE_BLURB, ROLE_LABEL } from './permissions.js';

const DEFAULT_SITE = 'https://designlang.app';

function message({ subject, heading, paragraphs, cta, footer, quote }) {
  const body = `<div style="font-size:22px;font-weight:800;letter-spacing:-0.02em;line-height:1.25;margin:0 0 14px;">${escapeHtml(heading)}</div>
${paragraphs.map((p) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:${COLORS.ink};">${escapeHtml(p)}</p>`).join('')}
${quote ? `<blockquote style="margin:0 0 18px;padding:12px 16px;border-radius:14px;background:${COLORS.purpleTint};color:${COLORS.ink};font-size:15px;line-height:1.55;white-space:pre-wrap;">${escapeHtml(quote)}</blockquote>` : ''}
<div style="margin-top:20px;">${button(cta.href, cta.label)}</div>`;
  return {
    subject,
    html: shell({ preheader: paragraphs[0], body, footer }),
    text: [heading, '', ...paragraphs, ...(quote ? ['', `> ${quote.replace(/\n/g, '\n> ')}`] : []), '', `${cta.label}: ${cta.href}`].join('\n'),
  };
}

/**
 * Invite to a workspace. `link` carries the one-time token, so it is built by
 * the caller and never stored.
 */
export function renderInviteEmail({ workspaceName, inviterEmail, role, link, expiresAt, siteUrl = DEFAULT_SITE }) {
  const days = Math.max(1, Math.round((new Date(expiresAt).getTime() - Date.now()) / 86_400_000));
  return message({
    subject: `${inviterEmail || 'Someone'} invited you to ${workspaceName} on designlang`,
    heading: `Join ${workspaceName}`,
    paragraphs: [
      `${inviterEmail || 'A teammate'} invited you to the ${workspaceName} workspace on designlang as ${ROLE_LABEL[role]?.toLowerCase() || role}. ${ROLE_BLURB[role] || ''}`.trim(),
      `Sign in with this email address to accept. The link works for ${days} ${days === 1 ? 'day' : 'days'}.`,
    ],
    cta: { href: link, label: 'Accept the invite' },
    footer: `If you weren't expecting this, ignore the email and nothing happens.<br><a href="${escapeHtml(siteUrl)}" style="color:${COLORS.muted};">designlang.app</a>`,
  });
}

/** A comment that mentions someone. `link` opens the project at that snapshot. */
export function renderMentionEmail({ authorEmail, workspaceName, projectName, target, excerpt, link, siteUrl = DEFAULT_SITE }) {
  const who = authorEmail || 'A teammate';
  const about = target ? `${target} in ${projectName}` : projectName;
  return message({
    subject: `${who} mentioned you in ${projectName}`,
    heading: `${who} mentioned you`,
    paragraphs: [`In ${workspaceName}, on ${about}:`],
    quote: String(excerpt || '').slice(0, 600),
    cta: { href: link, label: 'Open the comment' },
    footer: `You get this because someone @mentioned you in a ${escapeHtml(workspaceName)} comment.<br><a href="${escapeHtml(siteUrl)}/workspace" style="color:${COLORS.muted};">Manage your workspaces</a>`,
  });
}

/** Where a comment lives, for the mention email. */
export function commentLink(siteUrl, { projectId, snapshotId, commentId }) {
  const base = siteUrl.replace(/\/$/, '');
  const q = `id=${encodeURIComponent(projectId)}&snapshot=${encodeURIComponent(snapshotId)}&comments=1`;
  return `${base}/projects/view?${q}${commentId ? `#comment-${encodeURIComponent(commentId)}` : ''}`;
}
