// Real dependencies for the Brand Context routes: Supabase (service role) for
// keys and snapshots, the VM disk for the Vault's export bundle.

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { gunzip } from 'node:zlib';
import { promisify } from 'node:util';
import { adminClient, accountsConfigured, getUser } from '../account.js';
import { limiter } from './limiter.js';
import { createServerCache } from './service.js';
import { workspaceRole } from '../workspace/access.js';
import { guardServerForProject } from '../guard/store.js';

const gunzipAsync = promisify(gunzip);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function vaultDir() {
  return process.env.VAULT_DIR || join(process.env.DATA_DIR || '/data', 'vault');
}

async function rpc(name, args) {
  const { data, error } = await adminClient().rpc(name, args);
  if (error) throw new Error(error.message);
  return data;
}

// The workspace role of a user on a project, or null (also for a missing project).
async function projectRole(userId, projectId) {
  if (!UUID.test(String(projectId))) return null;
  const { data } = await adminClient().from('projects').select('workspace_id').eq('id', projectId).maybeSingle();
  return data ? workspaceRole(adminClient(), userId, data.workspace_id) : null;
}

export const supabaseStore = {
  useKey: (hash, units) => rpc('use_context_key', { p_hash: hash, p_units: units }),
  usageFor: (userId, projectId) => rpc('context_usage_for', { p_user: userId, p_project: projectId }),
  revokeKey: (userId, keyId) => rpc('revoke_context_key', { p_user: userId, p_key: keyId }),

  async createKey({ userId, projectId, label, hash, prefix, snapshotId }) {
    return rpc('create_context_key', {
      p_user: userId, p_project: projectId, p_label: label, p_hash: hash, p_prefix: prefix, p_snapshot: snapshotId,
    });
  },

  // Any member can see the list (labels and prefixes); minting and revoking are admin jobs in SQL.
  async listKeys(userId, projectId) {
    if (!(await projectRole(userId, projectId))) throw new Error('project_not_found');
    const { data, error } = await adminClient()
      .from('context_keys')
      .select('id, label, key_prefix, follow_latest, snapshot_id, created_at, last_used_at, revoked_at')
      .eq('project_id', projectId)
      .order('created_at', { ascending: false })
      .limit(50);
    if (error) throw new Error(error.message);
    return data;
  },

  async loadSnapshot({ projectId, snapshotId, followLatest }) {
    let q = adminClient().from('snapshots').select('id, data, created_at').eq('project_id', projectId);
    q = followLatest ? q.order('created_at', { ascending: false }).limit(1) : q.eq('id', snapshotId || '').limit(1);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return data?.[0] ? { id: data[0].id, data: data[0].data, createdAt: data[0].created_at } : null;
  },

  async latestSnapshotMeta(userId, projectId) {
    if (!(await projectRole(userId, projectId))) throw new Error('project_not_found');
    const { data } = await adminClient()
      .from('snapshots').select('id, label, created_at').eq('project_id', projectId)
      .order('created_at', { ascending: false }).limit(1);
    return data?.[0] || null;
  },

  // The Vault's export bundle (css variables, Tailwind theme). Optional: null
  // when the file is gone, and the server still works from the snapshot.
  async loadBundle(snapshotId) {
    if (!UUID.test(String(snapshotId))) return null;
    try {
      const raw = await readFile(join(vaultDir(), snapshotId, 'bundle.json.gz'));
      return JSON.parse((await gunzipAsync(raw)).toString('utf8'));
    } catch (err) {
      if (err.code === 'ENOENT') return null;
      throw err;
    }
  },
};

let cache;

export function defaultDeps() {
  if (!accountsConfigured()) return null;
  cache ??= createServerCache();
  return { store: supabaseStore, limiter, cache, getUser, guard: { serverForProject: (id) => guardServerForProject(id) } };
}

export function unavailable() {
  return Response.json({ error: 'Brand Context is unavailable right now.', code: 'accounts_unavailable' }, { status: 503 });
}
