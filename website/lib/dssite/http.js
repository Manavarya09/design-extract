// Shared plumbing for the /api/ds routes.

import { accountsConfigured, adminClient, getUser } from '../account.js';
import { SITE_ORIGIN } from '../changelog/http.js';
import { ACCESS_HEADER, GateError } from './access.js';
import { DsError } from './service.js';

export { SITE_ORIGIN };

export function db() {
  return accountsConfigured() ? adminClient() : null;
}

export const unavailable = () =>
  Response.json({ error: 'Docs sites are unavailable right now.', code: 'unavailable' }, { status: 503 });

export const notFound = () =>
  Response.json({ error: 'Not found.', code: 'not_found' }, { status: 404, headers: { 'cache-control': 'public, max-age=30' } });

// Owner routes: a signed-in user or a Response to return.
export async function requireUser(request) {
  if (!db()) return unavailable();
  const user = await getUser(request);
  if (!user) return Response.json({ error: 'Sign in to manage docs sites.', code: 'sign_in' }, { status: 401 });
  return user;
}

export const accessFrom = (request) => request.headers.get(ACCESS_HEADER) || null;

// Public reads. A site with a password is never cached by anyone, and only a
// listed, verified site may be indexed. An open site is revalidated on every
// visit (cheap with the ETag): a cached copy would keep showing it for minutes
// after the owner turns a password on or unpublishes it.
export function publicHeaders(site, type) {
  const open = !site.protected;
  return {
    ...(type && { 'content-type': type }),
    'cache-control': open ? 'public, no-cache' : 'private, no-store',
    'x-robots-tag': site.listed && site.verified && open ? 'index, follow' : 'noindex, nofollow',
    'access-control-allow-origin': '*',
    vary: ACCESS_HEADER,
  };
}

export function failure(err) {
  if (err instanceof DsError) return Response.json({ error: err.message, code: err.code }, { status: err.status });
  if (err instanceof GateError) {
    const headers = err.code === 'locked' ? { 'retry-after': '900' } : undefined;
    return Response.json({ error: err.message, code: err.code, ...(err.until && { until: err.until }) }, { status: err.status, headers });
  }
  console.error('[dssite]', err);
  return Response.json({ error: 'Something went wrong.', code: 'server_error' }, { status: 500 });
}

export const pageUrl = (site, ref) => `${SITE_ORIGIN}/ds/${site.listed && site.slug ? site.slug : ref}`;
