// Access control for the ops endpoints.
//
//   /api/metrics    Authorization: Bearer <METRICS_TOKEN>  (for Prometheus or curl)
//   /api/admin/ops  a signed-in Supabase user whose confirmed e-mail is in
//                   ADMIN_EMAILS (comma separated)
//
// Both answer 404 when not configured or not allowed, so the endpoints do not
// advertise themselves.

import { timingSafeEqual, createHash } from 'node:crypto';

export function adminEmails(env = process.env) {
  return new Set(String(env.ADMIN_EMAILS || '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean));
}

export function isAdminUser(user, env = process.env) {
  if (!user?.email) return false;
  // An unconfirmed address could be claimed by anyone, so it never counts.
  // Only email_confirmed_at proves the address: Supabase also sets
  // confirmed_at when just the phone number was confirmed.
  if (!user.email_confirmed_at) return false;
  return adminEmails(env).has(String(user.email).toLowerCase());
}

const digest = (s) => createHash('sha256').update(String(s)).digest();

export function tokenMatches(header, expected) {
  if (!expected) return false;
  const m = /^Bearer\s+(.+)$/i.exec(String(header || ''));
  if (!m) return false;
  return timingSafeEqual(digest(m[1].trim()), digest(expected));
}

const notFound = () => new Response('Not found', { status: 404, headers: { 'cache-control': 'no-store' } });
export { notFound };

// Returns the admin user, or a 404 Response to send back.
export async function requireAdmin(request, { getUser, env = process.env } = {}) {
  if (!adminEmails(env).size) return notFound();
  const user = await (getUser ? getUser(request) : (await import('../account.js')).getUser(request));
  return isAdminUser(user, env) ? user : notFound();
}
