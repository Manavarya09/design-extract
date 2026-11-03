// Supabase (service role) storage for Brand Guard, and the real deps the
// routes and the worker wire in. Every function is a thin query; the logic and
// the checks live in the pure modules next to this one.

import { adminClient, accountsConfigured } from '../account.js';
import { supabaseStore as contextStore } from '../context/deps.js';
import { buildSystem } from '../../../src/rebuild/system.js';
import { sanitizeRules } from './rules.js';
import { buildGuardServer } from './mcp.js';
import { githubAppConfig, createAppClient, createRepoClient, PERMISSIONS } from './github-app.js';

const must = ({ data, error }, what) => {
  if (error) throw new Error(`${what}: ${error.message}`);
  return data;
};

export const BRAND_COLUMNS = 'workspace_id, project_id, snapshot_id, system_id, rules, strictness, alert_threshold, alert_slack, alert_email, site_score, site_scored_at, last_alert_at, updated_at';

export function createGuardStore(db = adminClient()) {
  return {
    async brandFor(workspaceId) {
      return must(await db.from('guard_brands').select(BRAND_COLUMNS).eq('workspace_id', workspaceId).maybeSingle(), 'guard_brands') || null;
    },
    async brandForProject(projectId) {
      return must(await db.from('guard_brands').select(BRAND_COLUMNS).eq('project_id', projectId).limit(1), 'guard_brands')?.[0] || null;
    },
    async saveBrand(row) {
      return must(await db.from('guard_brands').upsert({ ...row, updated_at: new Date().toISOString() }, { onConflict: 'workspace_id' }).select(BRAND_COLUMNS).single(), 'guard_brands save');
    },
    async snapshotData(snapshotId) {
      const r = must(await db.from('snapshots').select('id, project_id, workspace_id, data, created_at').eq('id', snapshotId).maybeSingle(), 'snapshots');
      return r || null;
    },
    async latestSnapshot(projectId) {
      const r = must(await db.from('snapshots').select('id, project_id, workspace_id, data, created_at').eq('project_id', projectId)
        .order('created_at', { ascending: false }).limit(1), 'snapshots');
      return r?.[0] || null;
    },
    bundle: (snapshotId) => contextStore.loadBundle(snapshotId),
    async systemRow(systemId) {
      return must(await db.from('systems').select('id, project_id, workspace_id, params, snapshot_data, snapshot_id, name').eq('id', systemId).maybeSingle(), 'systems') || null;
    },

    // ---- GitHub ----
    recordDelivery: async (id) => must(await db.rpc('record_guard_delivery', { p_id: id }), 'record_guard_delivery') === true,
    async upsertInstallation(row) {
      must(await db.from('guard_installations').upsert(row, { onConflict: 'installation_id', ignoreDuplicates: false }), 'guard_installations');
    },
    async deleteInstallation(id) { must(await db.from('guard_installations').delete().eq('installation_id', id), 'guard_installations delete'); },
    async suspendInstallation(id, suspended) { must(await db.from('guard_installations').update({ suspended }).eq('installation_id', id), 'guard_installations suspend'); },
    async installation(id) {
      return must(await db.from('guard_installations').select('*').eq('installation_id', id).maybeSingle(), 'guard_installations') || null;
    },
    async claimInstallation(id, workspaceId, userId) {
      must(await db.from('guard_installations').update({ workspace_id: workspaceId, claimed_at: new Date().toISOString(), claimed_by: userId })
        .eq('installation_id', id).or(`workspace_id.is.null,workspace_id.eq.${workspaceId}`), 'claim installation');
      must(await db.from('guard_repos').update({ workspace_id: workspaceId }).eq('installation_id', id), 'claim repos');
    },
    async syncRepos(installationId, added, removed) {
      const inst = must(await db.from('guard_installations').select('workspace_id').eq('installation_id', installationId).maybeSingle(), 'inst');
      if (!inst) return; // the installation event has not arrived yet; it carries the repos too
      if (added.length) {
        must(await db.from('guard_repos').upsert(added.map((r) => ({ installation_id: installationId, repo_id: r.id, full_name: r.full_name, workspace_id: inst.workspace_id })), { onConflict: 'installation_id,repo_id' }), 'repos add');
      }
      if (removed.length) must(await db.from('guard_repos').delete().eq('installation_id', installationId).in('repo_id', removed.map((r) => r.id)), 'repos remove');
    },
    async repoLink(installationId, repoId) {
      const r = must(await db.from('guard_repos').select('workspace_id, enabled, strictness, full_name').eq('installation_id', installationId).eq('repo_id', repoId).maybeSingle(), 'guard_repos');
      if (!r) return null;
      const inst = must(await db.from('guard_installations').select('suspended, workspace_id').eq('installation_id', installationId).maybeSingle(), 'inst');
      if (!inst || inst.suspended || !inst.workspace_id) return null;
      return { ...r, workspace_id: inst.workspace_id };
    },
    async claimCheck(ws, repo, pr, sha) {
      return must(await db.rpc('claim_guard_check', { p_ws: ws, p_repo: repo, p_pr: pr, p_sha: sha }), 'claim_guard_check');
    },
    async recordCheck(row) { must(await db.from('guard_checks').insert(row), 'guard_checks'); },

    // ---- dashboard ----
    async usage(ws) { return must(await db.rpc('guard_usage_for', { p_ws: ws }), 'guard_usage_for'); },
    async repos(ws) {
      return must(await db.from('guard_repos').select('id, installation_id, repo_id, full_name, enabled, strictness, created_at').eq('workspace_id', ws).order('full_name'), 'repos') || [];
    },
    async installations(ws) {
      return must(await db.from('guard_installations').select('installation_id, account_login, account_type, suspended, claimed_at').eq('workspace_id', ws), 'installations') || [];
    },
    async checks(ws, sinceIso) {
      return must(await db.from('guard_checks').select('id, repo, pr_number, head_sha, kind, conclusion, score, errors, warnings, fixable, files, findings, created_at')
        .eq('workspace_id', ws).gte('created_at', sinceIso).order('created_at', { ascending: false }).limit(500), 'checks') || [];
    },
    async siteScores(ws, sinceIso) {
      return must(await db.from('guard_site_scores').select('id, snapshot_id, url, score, off_brand, created_at')
        .eq('workspace_id', ws).gte('created_at', sinceIso).order('created_at', { ascending: false }).limit(200), 'site scores') || [];
    },
    async recordSiteScore(row) { must(await db.from('guard_site_scores').insert(row), 'guard_site_scores'); },
    async updateRepo(ws, id, patch) {
      return must(await db.from('guard_repos').update(patch).eq('workspace_id', ws).eq('id', id).select('id').maybeSingle(), 'repo update');
    },
  };
}

/** The tuned token system for a brand, recomputed (systems are never stored computed). */
export function tunedFrom(systemRow) {
  if (!systemRow?.snapshot_data) return null;
  try { return buildSystem(systemRow.snapshot_data, systemRow.params || {}); } catch { return null; }
}

/** The Brand Guard MCP server for a project, when it is a workspace brand. */
export async function guardServerForProject(projectId, store = createGuardStore()) {
  const brand = await store.brandForProject(projectId);
  if (!brand?.rules) return null;
  const snap = brand.snapshot_id ? await store.snapshotData(brand.snapshot_id) : null;
  const bundle = snap ? await contextStore.loadBundle(snap.id).catch(() => null) : null;
  return buildGuardServer({
    rules: sanitizeRules(brand.rules),
    snapshot: snap?.data || null,
    bundle,
    strictness: brand.strictness,
    info: { serving: 'pinned', snapshotId: snap?.id || null },
  });
}

/** GitHub clients for the webhook flows, or null when the App is not configured. */
export function githubDeps(env = process.env, fetchImpl = globalThis.fetch) {
  const config = githubAppConfig(env);
  if (!config) return null;
  const app = createAppClient({ appId: config.appId, privateKey: config.privateKey, fetchImpl });
  return {
    config,
    github: {
      async repoClient(installationId, repo, scope) {
        const token = await app.installationToken(installationId, { repositoryIds: [repo.id], permissions: PERMISSIONS[scope] || PERMISSIONS.check });
        return createRepoClient({ token, repo, fetchImpl });
      },
    },
  };
}

export const guardAvailable = () => accountsConfigured();
