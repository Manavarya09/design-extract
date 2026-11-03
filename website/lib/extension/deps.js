// Real dependencies for the extension routes: Supabase (service role), the
// extraction engine with the network guard, and the Vault's save flow.

import { accountsConfigured, adminClient, getUser, interpretClaim, releaseRun } from '../account.js';
import { limiter } from '../context/limiter.js';
import { assertPublicUrl, createRequestGuard } from '../vault/guard.js';
import { createProjectRow, saveDesign } from '../vault/core.js';
import { hostOf } from './service.js';

async function rpc(name, args) {
  const { data, error } = await adminClient().rpc(name, args);
  if (error) throw new Error(error.message);
  return data;
}

const store = {
  useKey: (hash) => rpc('use_extension_key', { p_hash: hash }),
  revokeKey: (userId, keyId) => rpc('revoke_extension_key', { p_user: userId, p_key: keyId }),
  limits: (userId) => rpc('vault_limits', { p_user: userId }),

  createKey: ({ userId, label, hash, prefix }) =>
    rpc('create_extension_key', { p_user: userId, p_label: label, p_hash: hash, p_prefix: prefix }),

  async listKeys(userId) {
    const { data, error } = await adminClient()
      .from('extension_keys')
      .select('id, label, key_prefix, created_at, last_used_at')
      .eq('user_id', userId).is('revoked_at', null)
      .order('created_at', { ascending: false }).limit(20);
    if (error) throw new Error(error.message);
    return data;
  },

  // The extension saves into the user's personal workspace (it is billed to
  // their own credits), never into a team project they happen to have made.
  async findProjectForHost(userId, host) {
    const ws = await rpc('ensure_personal_workspace', { p_user: userId });
    const { data, error } = await adminClient()
      .from('projects').select('id, name, root_url, workspace_id')
      .eq('workspace_id', ws).order('created_at', { ascending: true });
    if (error) throw new Error(error.message);
    return (data || []).find((p) => hostOf(p.root_url) === host) || null;
  },

  createProject: (userId, { name, root_url }) =>
    createProjectRow(adminClient(), { id: userId }, { name, root_url }),

  async deleteProject(userId, id) {
    await adminClient().from('projects').delete().eq('id', id).eq('user_id', userId);
  },
};

// One credit, billed as a web run so a Free account's 3 free runs work here too.
async function claim(userId, url) {
  const { data, error } = await adminClient().rpc('claim_credits', {
    p_user: userId, p_tool: 'extract', p_url: String(url).slice(0, 2048), p_units: 1, p_source: 'web',
  });
  if (error) {
    console.error('[extension] claim_credits failed', error.message);
    return { ok: false, status: 503, code: 'accounts_unavailable', error: 'Could not check your plan. Try again in a minute.' };
  }
  return interpretClaim(data);
}

async function extract(url) {
  const [{ extractDesignLanguage }, { getBrowserOptions }] = await Promise.all([
    import('../../../src/index.js'),
    import('../browser.js'),
  ]);
  return extractDesignLanguage(url, {
    ...(await getBrowserOptions()),
    requestGuard: createRequestGuard(),
    viewportScreenshot: true,
  });
}

export function defaultDeps() {
  if (!accountsConfigured()) return null;
  return {
    store,
    limiter,
    getUser,
    assertPublicUrl,
    claim,
    release: (c) => releaseRun({ user: true, runId: c.runId }),
    extract,
    async saveDesign({ userId, project, url, design, runId }) {
      return saveDesign({ db: adminClient(), user: { id: userId }, project, url, design, source: 'manual', runId });
    },
  };
}

export function unavailable() {
  return Response.json({ error: 'The extension API is unavailable right now.', code: 'accounts_unavailable' }, { status: 503 });
}
