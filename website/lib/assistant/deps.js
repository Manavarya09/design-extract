// Real dependencies for the assistant routes: Supabase (service role) for
// messages, keys and snapshots, and the credit system for metering.

import { adminClient, accountsConfigured, getUser, interpretClaim, releaseRun } from '../account.js';
import { limiter } from '../context/limiter.js';
import { supabaseStore as contextStore } from '../context/deps.js';
import { workspaceRole } from '../workspace/access.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function check({ error }) {
  if (error) throw new Error(error.message);
}

export const assistantStore = {
  // { snapshot, bundle, snapshotId } for a project in a workspace the user
  // belongs to (any role may read), or null.
  async loadFacts(userId, projectId) {
    if (!UUID.test(String(projectId))) return null;
    const ws = await projectWorkspace(projectId);
    if (!ws || !(await workspaceRole(adminClient(), userId, ws))) return null;
    const snap = await contextStore.loadSnapshot({ projectId, snapshotId: null, followLatest: true });
    if (!snap) return { snapshot: null };
    const bundle = await contextStore.loadBundle(snap.id).catch(() => null);
    return { snapshot: snap.data, bundle, snapshotId: snap.id };
  },

  // Projects across every workspace the user is a member of.
  async listProjects(userId) {
    const m = await adminClient().from('workspace_members').select('workspace_id').eq('user_id', userId);
    check(m);
    const wsIds = (m.data || []).map((row) => row.workspace_id);
    if (!wsIds.length) return [];
    const r = await adminClient().from('projects').select('id, root_url').in('workspace_id', wsIds).order('created_at', { ascending: false }).limit(30);
    check(r);
    return (r.data || []).map((p) => ({ id: p.id, rootUrl: p.root_url }));
  },

  async recentMessages(userId, projectId, n) {
    const r = await adminClient().from('assistant_messages').select('role, content')
      .eq('user_id', userId).eq('project_id', projectId).order('id', { ascending: false }).limit(n);
    check(r);
    return (r.data || []).reverse();
  },

  async listMessages(userId, projectId, n) {
    const r = await adminClient().from('assistant_messages').select('id, role, content, mode, created_at')
      .eq('user_id', userId).eq('project_id', projectId).order('id', { ascending: false }).limit(n);
    check(r);
    return (r.data || []).reverse();
  },

  async appendMessages(rows) {
    check(await adminClient().from('assistant_messages').insert(rows));
    check(await adminClient().rpc('trim_assistant_history', { p_project: rows[0].project_id, p_keep: 200 }));
  },

  async clearMessages(userId, projectId) {
    check(await adminClient().from('assistant_messages').delete().eq('user_id', userId).eq('project_id', projectId));
  },

  async getKey(userId) {
    const r = await adminClient().from('assistant_keys').select('ciphertext, hint').eq('user_id', userId).maybeSingle();
    check(r);
    return r.data || null;
  },

  async setKey(userId, ciphertext, hint) {
    check(await adminClient().from('assistant_keys').upsert({ user_id: userId, ciphertext, hint, created_at: new Date().toISOString() }));
  },

  async deleteKey(userId) {
    check(await adminClient().from('assistant_keys').delete().eq('user_id', userId));
  },

  async creditStatus(userId) {
    const r = await adminClient().from('credit_status').select('plan, credits_used, credits_limit').eq('user_id', userId).maybeSingle();
    check(r);
    return r.data || null;
  },
};

// The workspace a project belongs to, or null.
async function projectWorkspace(projectId) {
  if (!UUID.test(String(projectId))) return null;
  const r = await adminClient().from('projects').select('workspace_id').eq('id', projectId).maybeSingle();
  check(r);
  return r.data?.workspace_id || null;
}

// Spend `units` credits as an 'assistant' run, billed to the project's
// workspace (claim_credits checks the caller's role there).
// { ok: true, claim } or { ok: false, status, code, error }.
// `tool` is the runs.tool value; the guidelines writer bills its runs the same way.
export const claimFor = (tool) => async function claim(userId, units, projectId) {
  let workspace = null;
  try { workspace = await projectWorkspace(projectId); } catch { /* fall through to the error below */ }
  if (!workspace) {
    return { ok: false, status: 404, code: 'not_found', error: 'Project not found.' };
  }
  const { data, error } = await adminClient().rpc('claim_credits', {
    p_user: userId, p_tool: tool, p_url: `project:${projectId}`, p_units: units, p_source: 'web', p_workspace: workspace,
  });
  if (error) {
    console.error(`[${tool}] claim_credits failed`, error.message);
    return { ok: false, status: 503, code: 'accounts_unavailable', error: 'Could not check your plan. Try again in a minute.' };
  }
  const r = interpretClaim(data);
  if (!r.ok) return r;
  const { ok, ...rest } = r;
  return { ok: true, claim: { user: { id: userId }, ...rest } };
};

const claim = claimFor('assistant');

export function defaultDeps() {
  if (!accountsConfigured()) return null;
  return {
    store: assistantStore,
    limiter,
    getUser,
    claim,
    release: releaseRun,
    fetch: globalThis.fetch,
    env: { ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY || '', ASSISTANT_KEY_SECRET: process.env.ASSISTANT_KEY_SECRET || '' },
  };
}

export function unavailable() {
  return Response.json({ error: 'The assistant is unavailable right now.', code: 'accounts_unavailable' }, { status: 503 });
}
