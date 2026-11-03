// Shared plumbing for the /api/log routes.

import { accountsConfigured, adminClient, getUser } from '../account.js';
import { ChangelogError } from './publish.js';
import { robotsFor } from './seo.js';

export function db() {
  return accountsConfigured() ? adminClient() : null;
}

export const unavailable = () =>
  Response.json({ error: 'Changelogs are unavailable right now.', code: 'unavailable' }, { status: 503 });

export const notFound = () =>
  Response.json({ error: 'Not found.', code: 'not_found' }, { status: 404, headers: { 'cache-control': 'public, max-age=30' } });

// Public reads: cached at the edge, and noindex unless the log is listed and verified.
export function publicHeaders(log, type) {
  return {
    ...(type && { 'content-type': type }),
    'cache-control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=600',
    'x-robots-tag': robotsFor(log).replace(',follow', '').replace(',nofollow', ''),
    'access-control-allow-origin': '*',
  };
}

// Where the API is reachable from outside, for feed self links.
export function apiOrigin(request) {
  const env = process.env.API_PUBLIC_URL || process.env.NEXT_PUBLIC_API_BASE;
  return (env || new URL(request.url).origin).replace(/\/$/, '');
}

export const SITE_ORIGIN = (process.env.NEXT_PUBLIC_SITE_URL || 'https://designlang.app').replace(/\/$/, '');

// Owner routes: a signed-in user or a Response to return.
export async function requireUser(request) {
  if (!db()) return unavailable();
  const user = await getUser(request);
  if (!user) return Response.json({ error: 'Sign in to manage changelogs.', code: 'sign_in' }, { status: 401 });
  return user;
}

export function failure(err) {
  if (err instanceof ChangelogError) {
    return Response.json({ error: err.message, code: err.code }, { status: err.status });
  }
  console.error('[changelog]', err);
  return Response.json({ error: 'Something went wrong.', code: 'server_error' }, { status: 500 });
}
