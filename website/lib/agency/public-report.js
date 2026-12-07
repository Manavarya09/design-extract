// The password-protected report a client opens from a link. Shared by the page
// and the PDF route. The token never touches the database in the clear: only
// its SHA-256 does.

import { adminClient, accountsConfigured } from '../account.js';
import { sha256Hex, looksLikeReportToken } from './secrets.js';
import { verifyPassword, signAccess, verifyAccess, accessCookieName, readCookie, ACCESS_SECONDS } from './password.js';
import { agencySecretProblem } from './crypto.js';
import { renderGateHtml, renderGoneHtml } from './render.js';

export const SECURITY_HEADERS = {
  'content-type': 'text/html; charset=utf-8',
  'cache-control': 'no-store',
  'x-robots-tag': 'noindex, nofollow',
  'referrer-policy': 'no-referrer',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'content-security-policy': "default-src 'none'; img-src data:; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
};

export const html = (body, status = 200, extra = {}) => new Response(body, { status, headers: { ...SECURITY_HEADERS, ...extra } });
export const gone = () => html(renderGoneHtml(), 404);

export function secretOrNull() {
  if (agencySecretProblem()) return null;
  return process.env.AGENCY_SECRET;
}

export function tokenHash(token) {
  return looksLikeReportToken(token) ? sha256Hex(token) : null;
}

// The live report behind a cookie that proves the password, else null.
export async function reportFromCookie(request, token) {
  const secret = secretOrNull();
  const hash = tokenHash(token);
  if (!secret || !hash || !accountsConfigured()) return null;
  const cookie = readCookie(request.headers.get('cookie'), accessCookieName(hash));
  if (!verifyAccess(cookie, hash, secret)) return null;
  const { data } = await adminClient().rpc('report_for_link', { p_hash: hash });
  return data || null;
}

// A password attempt. { report } on success, else { response }.
export async function attempt(request, token, password) {
  const secret = secretOrNull();
  const hash = tokenHash(token);
  if (!hash) return { response: gone() };
  if (!secret || !accountsConfigured()) return { response: html(renderGateHtml({ error: 'This report is unavailable right now.' }), 503) };
  const db = adminClient();
  const { data: begin, error } = await db.rpc('report_link_begin', { p_hash: hash });
  if (error) return { response: html(renderGateHtml({ error: 'This report is unavailable right now.' }), 503) };
  if (begin.state === 'missing' || begin.state === 'gone') return { response: gone() };
  if (begin.state === 'locked') {
    return { response: html(renderGateHtml({ error: 'Too many wrong passwords. Try again in 15 minutes.', locked: true }), 429, { 'retry-after': '900' }) };
  }
  if (!(await verifyPassword(password, begin.password_hash))) {
    return { response: html(renderGateHtml({ error: 'That password is not right.' }), 401) };
  }
  await db.rpc('report_link_success', { p_id: begin.id });
  const { data: report } = await db.rpc('report_for_link', { p_hash: hash });
  if (!report) return { response: gone() };
  const cookie = `${accessCookieName(hash)}=${signAccess(hash, secret)}; Max-Age=${ACCESS_SECONDS}; Path=/api/r/${token}; HttpOnly; Secure; SameSite=Lax`;
  return { report, cookie };
}
