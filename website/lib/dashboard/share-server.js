// Server side of share links: making tokens, creating and revoking through the
// SQL functions, and loading what a public viewer is allowed to see.

import { randomBytes } from 'node:crypto';
import { annotateDiff, diffSnapshots } from '../../../src/snapshot/index.js';
import { dbFailure, fail } from '../vault/core.js';
import { isShareToken, publicPayload, shareState } from './share.js';

// 16 random bytes as 22 characters of base64url.
export const newToken = () => randomBytes(16).toString('base64url');

const SHARE_REFUSALS = {
  bad_expiry: [400, 'bad_expiry', 'That expiry is not allowed.'],
  not_found: [404, 'not_found', 'That item was not found.'],
  share_limit: [409, 'share_limit', 'You have 50 live share links. Revoke one to make another.'],
};

export function shareRefusal(error) {
  const hit = SHARE_REFUSALS[String(error?.message || '').trim()];
  return hit ? fail(...hit) : null;
}

export async function createShare(db, user, { kind, a, b, project, expiresAt }) {
  const { data, error } = await db.rpc('create_share', {
    p_user: user.id, p_kind: kind, p_a: a || null, p_b: b || null, p_project: project || null,
    p_token: newToken(), p_expires: expiresAt || null,
  });
  if (error) return { response: shareRefusal(error) || dbFailure(error, 'create_share') };
  return { share: Array.isArray(data) ? data[0] : data };
}

const PUBLIC_SNAPSHOT = 'url, data, created_at';

async function snapshotRow(db, id) {
  const { data } = await db.from('snapshots').select(PUBLIC_SNAPSHOT).eq('id', id).maybeSingle();
  return data || null;
}

// The public payload for a token, or { status, code } for why not. Revoked,
// expired and unknown tokens all read as 404 so a revoked link says nothing
// about whether it ever existed.
export async function loadPublicShare(db, token, now = new Date()) {
  if (!isShareToken(token)) return { status: 404, code: 'not_found' };
  const { data: share, error } = await db.from('shares').select('*').eq('token', token).maybeSingle();
  if (error) return { status: 500, code: 'vault_error' };
  if (!share || shareState(share, now) !== 'live') return { status: 404, code: 'not_found' };

  if (share.kind === 'snapshot') {
    const a = await snapshotRow(db, share.a);
    return a ? { payload: publicPayload(share, { a }) } : { status: 404, code: 'not_found' };
  }
  if (share.kind === 'compare') {
    const [a, b] = await Promise.all([snapshotRow(db, share.a), snapshotRow(db, share.b)]);
    if (!a || !b) return { status: 404, code: 'not_found' };
    return { payload: publicPayload(share, { a, b, diff: annotateDiff(diffSnapshots(a.data, b.data)) }) };
  }
  // A project: its newest snapshot, plus when each was read and the colours.
  const { data: rows } = await db.from('snapshots')
    .select('url, data, created_at, roles:data->roles').eq('project_id', share.project_id)
    .order('created_at', { ascending: false }).limit(30);
  const latest = rows?.[0] || null;
  if (!latest) return { status: 404, code: 'not_found' };
  let site = null;
  try { site = new URL(latest.url).hostname.replace(/^www\./, ''); } catch { /* leave null */ }
  return { payload: publicPayload(share, { latest, history: rows, site }) };
}
