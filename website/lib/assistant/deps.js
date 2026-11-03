// Real dependencies for the assistant routes: Supabase (service role) for
// messages, keys and snapshots, and the credit system for metering.

import { adminClient, accountsConfigured, getUser, interpretClaim, releaseRun } from '../account.js';
import { limiter } from '../context/limiter.js';
import { supabaseStore as contextStore } from '../context/deps.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function check({ error }) {
  if (error) throw new Error(error.message);
}

export const assistantStore = {
  // { snapshot, bundle, snapshotId } for a project the user owns, or null.
  async loadFacts(userId, projectId) {
    if (!UUID.test(String(projectId))) return null;
    const own = await adminClient().from('projects').select('id').eq('id', projectId).eq('user_id', userId).maybeSingle();
    check(own);
    if (!own.data) return null;
    const snap = await contextStore.loadSnapshot({ projectId, snapshotId: null, followLatest: true });
    if (!snap) return { snapshot: null };
    const bundle = await contextStore.loadBundle(snap.id).catch(() => null);
    return { snapshot: snap.data, bundle, snapshotId: snap.id };
  },

  async listProjects(userId) {
    const r = await adminClient().from('projects').select('id, root_url').eq('user_id', userId).order('created_at', { ascending: false }).limit(30);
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

// Spend `units` credits as an 'assistant' run. { ok: true, claim } or { ok: false, status, code, error }.
async function claim(userId, units, projectId) {
  const { data, error } = await adminClient().rpc('claim_credits', {
    p_user: userId, p_tool: 'assistant', p_url: `project:${projectId}`, p_units: units, p_source: 'web',
  });
  if (error) {
    console.error('[assistant] claim_credits failed', error.message);
    return { ok: false, status: 503, code: 'accounts_unavailable', error: 'Could not check your plan. Try again in a minute.' };
  }
  const r = interpretClaim(data);
  if (!r.ok) return r;
  const { ok, ...rest } = r;
  return { ok: true, claim: { user: { id: userId }, ...rest } };
}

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
