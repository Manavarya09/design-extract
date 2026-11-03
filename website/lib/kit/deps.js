// Real dependencies for the kit routes: Supabase (service role) for kits and
// credits, the guarded browser for the source capture, a local-only browser
// for the renders. service.js only sees the shape of this object, so tests
// swap it for fakes.

import { adminClient, accountsConfigured, getUser, interpretClaim, releaseRun } from '../account.js';
import { limiter } from '../context/limiter.js';
import { assistantStore } from '../assistant/deps.js';
import { workspaceRole } from '../workspace/access.js';
import { assertPublicUrl, createRequestGuard, hostedEngineOptions, hostedGuardEnabled } from '../net-guard.js';
import { getLocalBrowserOptions } from '../browser.js';
import { captureSource } from './capture.js';
import { openRenderer } from './render.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STALE_MINUTES = 10;
const LIST_COLUMNS = 'id, project_id, url, status, overall, cost_usd, credits, created_at, finished_at';

function check({ error }) {
  if (error) throw new Error(error.message);
}

async function projectWorkspace(projectId) {
  if (!UUID.test(String(projectId))) return null;
  const r = await adminClient().from('projects').select('workspace_id').eq('id', projectId).maybeSingle();
  check(r);
  return r.data?.workspace_id || null;
}

export const kitStore = {
  loadFacts: assistantStore.loadFacts,
  creditStatus: assistantStore.creditStatus,

  // A run whose server died holds the "one at a time" slot. After STALE_MINUTES it is
  // failed and its credits are returned.
  async sweepStale(userId) {
    const cutoff = new Date(Date.now() - STALE_MINUTES * 60_000).toISOString();
    const r = await adminClient().from('kits').select('id, run_id').eq('user_id', userId).eq('status', 'running').lt('created_at', cutoff);
    check(r);
    for (const row of r.data || []) {
      const u = await adminClient().from('kits').update({ status: 'failed', error: 'stale', finished_at: new Date().toISOString() }).eq('id', row.id).eq('status', 'running');
      check(u);
      if (row.run_id != null) await releaseRun({ user: { id: userId }, runId: row.run_id });
    }
  },

  async createKit({ userId, projectId, snapshotId, url, credits, runId }) {
    const workspace = await projectWorkspace(projectId);
    if (!workspace) throw new Error('project not found');
    const r = await adminClient().from('kits').insert({
      user_id: userId, project_id: projectId, workspace_id: workspace, snapshot_id: snapshotId, url, credits, run_id: runId,
    }).select('id').single();
    if (r.error) {
      if (r.error.code === '23505') throw Object.assign(new Error('busy'), { code: 'kit_busy' });
      throw new Error(r.error.message);
    }
    return r.data.id;
  },

  async finishKit(id, { result, media, overall, costUsd }) {
    check(await adminClient().from('kits').update({
      status: 'done', result, media, overall, cost_usd: costUsd, model: result.model, finished_at: new Date().toISOString(),
    }).eq('id', id));
  },

  async failKit(id, error) {
    check(await adminClient().from('kits').update({ status: 'failed', error: String(error).slice(0, 80), finished_at: new Date().toISOString() }).eq('id', id));
  },

  // The kit with its result, if the user is in its workspace.
  async getKit(userId, id) {
    const r = await adminClient().from('kits').select(`${LIST_COLUMNS}, workspace_id, error, result, media`).eq('id', id).maybeSingle();
    check(r);
    if (!r.data) return null;
    if (!(await workspaceRole(adminClient(), userId, r.data.workspace_id))) return null;
    const { workspace_id, ...kit } = r.data;
    return kit;
  },

  async listKits(userId, projectId) {
    const r = await adminClient().from('kits').select(LIST_COLUMNS).eq('project_id', projectId).order('created_at', { ascending: false }).limit(10);
    check(r);
    return r.data || [];
  },
};

// Spend `units` credits as a 'kit' run, billed to the project's workspace.
async function claim(userId, units, projectId) {
  let workspace = null;
  try { workspace = await projectWorkspace(projectId); } catch { /* handled below */ }
  if (!workspace) return { ok: false, status: 404, code: 'not_found', error: 'Project not found.' };
  const { data, error } = await adminClient().rpc('claim_credits', {
    p_user: userId, p_tool: 'kit', p_url: `project:${projectId}`, p_units: units, p_source: 'web', p_workspace: workspace,
  });
  if (error) {
    console.error('[kit] claim_credits failed', error.message);
    return { ok: false, status: 503, code: 'accounts_unavailable', error: 'Could not check your plan. Try again in a minute.' };
  }
  const r = interpretClaim(data);
  if (!r.ok) return r;
  const { ok, ...rest } = r;
  return { ok: true, claim: { user: { id: userId }, ...rest } };
}

// The source page, read behind the same guard as every other hosted read.
async function capture(url, { primaryHex }) {
  const [{ openSession, loadAndSettle }, { extractButtonVariants }, { captureComponentStates }] = await Promise.all([
    import('../../../src/deep/session.js'),
    import('../../../src/extractors/button-variants.js'),
    import('../../../src/deep/component-states.js'),
  ]);
  const browser = await getLocalBrowserOptions();
  const guard = hostedGuardEnabled() ? await hostedEngineOptions() : { requestGuard: createRequestGuard({ cacheMs: 60_000 }) };
  return captureSource(url, {
    openSession, loadAndSettle, extractButtonVariants, captureComponentStates, sessionOptions: { ...browser, ...guard },
  }, { primaryHex });
}

// The renders: a local browser that cannot reach any network.
async function renderer() {
  const [{ chromium }, { installRequestGuard }] = await Promise.all([import('playwright-core'), import('../../../src/crawler.js')]);
  const browser = await getLocalBrowserOptions();
  return openRenderer({
    chromium,
    launchOptions: { ...(browser.executablePath && { executablePath: browser.executablePath }), ...(browser.browserArgs && { args: browser.browserArgs }) },
    installRequestGuard,
    innerGuard: createRequestGuard(),
  });
}

export function defaultDeps() {
  if (!accountsConfigured()) return null;
  return {
    store: kitStore,
    limiter,
    getUser,
    claim,
    release: releaseRun,
    fetch: globalThis.fetch,
    env: { ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY || '' },
    assertPublicUrl,
    capture,
    openRenderer: renderer,
  };
}

export function unavailable() {
  return Response.json({ error: 'Kits are unavailable right now.', code: 'accounts_unavailable' }, { status: 503 });
}
