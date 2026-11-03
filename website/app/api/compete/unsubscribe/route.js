// /api/compete/unsubscribe?g=<groupId>&t=<token>
//
// The link in every Competitor Watch digest. No sign-in: the token is an HMAC
// of the group id (WORKER_HMAC_SECRET). GET only shows a confirm page, because
// mail scanners prefetch links and must not unsubscribe anyone. POST does it,
// and is also what mail clients send for List-Unsubscribe-Post (RFC 8058).

import { accountsConfigured, adminClient } from '../../../../lib/account.js';
import { verifyDigestToken } from '../../../../lib/compete/digest.js';
import { isUuid } from '../../../../lib/compete/input.js';
import { COLORS, escapeHtml } from '../../../../lib/email.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function page(title, body, status = 200) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;background:${COLORS.page};font-family:-apple-system,'Segoe UI',Helvetica,Arial,sans-serif;color:${COLORS.ink};">
<div style="max-width:480px;margin:56px auto;padding:0 16px;"><div style="background:${COLORS.navy};border-radius:22px 22px 0 0;padding:20px 28px;font-size:20px;font-weight:800;color:#fff;">design<span style="color:${COLORS.lime}">lang</span></div>
<div style="background:#fff;border-radius:0 0 22px 22px;padding:28px;line-height:1.6;">${body}</div></div></body></html>`;
  return new Response(html, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}

function params(request) {
  const u = new URL(request.url);
  return { g: u.searchParams.get('g') || '', t: u.searchParams.get('t') || '' };
}

const valid = ({ g, t }) => isUuid(g) && verifyDigestToken(g, t, process.env.WORKER_HMAC_SECRET || '');

export async function GET(request) {
  const p = params(request);
  if (!valid(p)) return page('Link not valid', '<h1 style="margin:0 0 8px;font-size:22px;">This link is not valid</h1><p>It may have been copied incompletely. You can switch the weekly email off from the Competitor Watch page.</p>', 400);
  let name = 'this watch group';
  if (accountsConfigured()) {
    const { data } = await adminClient().from('compete_groups').select('name').eq('id', p.g).maybeSingle();
    if (data?.name) name = data.name;
  }
  const action = `/api/compete/unsubscribe?g=${encodeURIComponent(p.g)}&t=${encodeURIComponent(p.t)}`;
  return page('Stop the weekly email', `<h1 style="margin:0 0 8px;font-size:22px;">Stop the weekly email for ${escapeHtml(name)}?</h1>
<p>The sites keep being checked and the comparison page stays up to date. You just won't get the email.</p>
<form method="post" action="${escapeHtml(action)}"><button type="submit" style="background:${COLORS.purple};color:#fff;border:0;border-radius:999px;padding:14px 22px;font-size:15px;font-weight:700;cursor:pointer;">Stop the email</button></form>`);
}

export async function POST(request) {
  const p = params(request);
  if (!valid(p)) return page('Link not valid', '<h1 style="margin:0 0 8px;font-size:22px;">This link is not valid</h1>', 400);
  if (!accountsConfigured()) return page('Try again later', '<p>We could not save that just now. Try the link again in a minute.</p>', 503);
  const { error } = await adminClient().from('compete_groups').update({ digest_enabled: false }).eq('id', p.g);
  if (error) {
    console.error('[compete] unsubscribe failed', error.message);
    return page('Try again later', '<p>We could not save that just now. Try the link again in a minute.</p>', 503);
  }
  return page('Unsubscribed', '<h1 style="margin:0 0 8px;font-size:22px;">Done</h1><p>You will not get the weekly email for this group. You can switch it back on from the Competitor Watch page.</p>');
}
