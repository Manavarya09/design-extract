// /api/account/email-prefs/unsubscribe?u=<userId>&p=<pref>&t=<token>
//
// The link in the optional account emails (80% credit heads-up, monthly usage
// summary). No sign-in: the token is an HMAC of the user and the preference
// (WORKER_HMAC_SECRET). GET only shows a confirm page, because mail scanners
// prefetch links; POST does it, and is what mail clients send for the
// List-Unsubscribe-Post header (RFC 8058).

import { accountsConfigured, adminClient } from '../../../../../lib/account.js';
import { PREFS, isPref, normalizePrefs, verifyPrefsToken } from '../../../../../lib/email-prefs.js';
import { escapeHtml, COLORS } from '../../../../../lib/email.js';
import { isUuid } from '../../../../../lib/monitors-api.js';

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
  return { u: u.searchParams.get('u') || '', p: u.searchParams.get('p') || '', t: u.searchParams.get('t') || '' };
}

const valid = ({ u, p, t }) => isUuid(u) && isPref(p) && verifyPrefsToken(u, p, t, process.env.WORKER_HMAC_SECRET || '');

const BAD = '<h1 style="margin:0 0 8px;font-size:22px;">This link is not valid</h1><p>It may have been copied incompletely. You can change your email settings from your usage page.</p>';
const RETRY = '<p>We could not save that just now. Try the link again in a minute.</p>';

export async function GET(request) {
  const q = params(request);
  if (!valid(q)) return page('Link not valid', BAD, 400);
  const action = `/api/account/email-prefs/unsubscribe?u=${encodeURIComponent(q.u)}&p=${encodeURIComponent(q.p)}&t=${encodeURIComponent(q.t)}`;
  return page('Unsubscribe', `<h1 style="margin:0 0 8px;font-size:22px;">Stop this email?</h1>
<p>You will no longer get the ${escapeHtml(PREFS[q.p].toLowerCase())}. Emails about your account and billing still arrive, and you can switch this back on from your usage page.</p>
<form method="post" action="${escapeHtml(action)}"><button type="submit" style="background:${COLORS.purple};color:#fff;border:0;border-radius:999px;padding:14px 22px;font-size:15px;font-weight:700;cursor:pointer;">Unsubscribe</button></form>`);
}

export async function POST(request) {
  const q = params(request);
  if (!valid(q)) return page('Link not valid', BAD, 400);
  if (!accountsConfigured()) return page('Try again later', RETRY, 503);
  const db = adminClient();
  const { data } = await db.from('profiles').select('email_prefs').eq('id', q.u).maybeSingle();
  const next = { ...normalizePrefs(data?.email_prefs), [q.p]: false };
  const { error } = await db.from('profiles').update({ email_prefs: next }).eq('id', q.u);
  if (error) {
    console.error('[account] unsubscribe failed', error.message);
    return page('Try again later', RETRY, 503);
  }
  return page('Unsubscribed', `<h1 style="margin:0 0 8px;font-size:22px;">Done</h1><p>You will not get the ${escapeHtml(PREFS[q.p].toLowerCase())} any more. You can switch it back on from your usage page.</p>`);
}
