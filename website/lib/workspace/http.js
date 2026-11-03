// Plumbing shared by the /api/workspaces, /api/invites and /api/comments routes.

import { requireUser } from '../vault/core.js';
import { workspaceFailure } from './errors.js';
import { isUuid } from '../vault/files.js';

export { requireUser };

export const noStore = { 'cache-control': 'no-store' };

export function fail(status, code, error) {
  return Response.json({ error, code }, { status });
}

export function siteUrl() {
  return (process.env.SITE_URL || 'https://designlang.app').replace(/\/$/, '');
}

// The JSON body, or a Response (400).
export async function readBody(request) {
  try {
    const body = await request.json();
    return body && typeof body === 'object' ? body : fail(400, 'bad_request', 'Invalid JSON body.');
  } catch {
    return fail(400, 'bad_request', 'Invalid JSON body.');
  }
}

// A workspace id from the URL, or a 404 Response.
export function workspaceIdOf(id) {
  return isUuid(id) ? id : fail(404, 'not_found', 'Workspace not found.');
}

// A Response for a failed rpc: ours when we know the message, else a logged 500.
export function rpcFailure(error, what) {
  const known = workspaceFailure(error);
  if (known) return known;
  console.error(`[workspace] ${what} failed`, error?.message);
  return fail(500, 'workspace_error', 'Something went wrong. Try again in a minute.');
}

// Trim and bound a name; null when empty.
export function cleanName(raw, max = 60) {
  const n = String(raw ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
  return n || null;
}
