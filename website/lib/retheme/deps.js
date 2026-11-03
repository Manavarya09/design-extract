// Real dependencies for the re-theme routes. service.js only sees the shape
// of this object, so tests swap it for fakes.

import { adminClient, accountsConfigured, getUser } from '../account.js';
import { limiter } from '../context/limiter.js';
import { assistantStore } from '../assistant/deps.js';
import { workspaceRole } from '../workspace/access.js';
import { getLocalBrowserOptions } from '../browser.js';
import { createGitHub } from '../debt/github.js';
import { debtSecretConfigured, decryptToken, redact } from '../debt/secret.js';
import { createAI, resolveProvider, aiEnv } from '../ai/provider.js';
import { hostOf } from '../vault/core.js';
import { sandboxBackend } from './sandbox.js';
import { chromiumOpener } from './verify.js';

const JOB_COLUMNS = 'id, project_id, source_url, source_host, repo, title, status, branch, pr_number, pr_url, verify_mode, brand_score, brand_before, created_at, finished_at';

function check({ error }) {
  if (error) throw new Error(error.message);
}

export const rethemeStore = {
  async loadSource(userId, projectId) {
    const r = await adminClient().from('projects').select('id, root_url, workspace_id').eq('id', projectId).maybeSingle();
    check(r);
    if (!r.data || !(await workspaceRole(adminClient(), userId, r.data.workspace_id))) return null;
    const facts = await assistantStore.loadFacts(userId, projectId);
    const url = facts?.snapshot?.url || r.data.root_url;
    return { workspaceId: r.data.workspace_id, url, host: hostOf(url), snapshot: facts?.snapshot || null };
  },
  async projects(userId) {
    const list = await assistantStore.listProjects(userId);
    return list.slice(0, 30).map((p) => ({ id: p.id, url: p.rootUrl, host: hostOf(p.rootUrl) }));
  },
  async connections(userId) {
    const r = await adminClient().from('debt_connections').select('id, repo, token_hint, default_branch, last_used_at').eq('user_id', userId).order('created_at', { ascending: false });
    check(r);
    return r.data || [];
  },
  async connection(userId, id) {
    const r = await adminClient().from('debt_connections').select('id, repo, token_enc').eq('id', id).eq('user_id', userId).maybeSingle();
    check(r);
    return r.data || null;
  },
  async touchConnection(id) {
    check(await adminClient().from('debt_connections').update({ last_used_at: new Date().toISOString() }).eq('id', id));
  },
  async planOf(userId, workspaceId) {
    const { data, error } = await adminClient().rpc('plan_features', { p_user: userId, p_workspace: workspaceId });
    if (error) throw new Error(error.message);
    return data?.plan || 'free';
  },
  async used(workspaceId) {
    const { data, error } = await adminClient().rpc('retheme_used', { p_workspace: workspaceId });
    if (error) throw new Error(error.message);
    return Number(data) || 0;
  },
  async start({ userId, workspaceId, limit, projectId, connectionId, sourceUrl, sourceHost, repo, options }) {
    const { data, error } = await adminClient().rpc('start_retheme', {
      p_user: userId, p_workspace: workspaceId, p_limit: limit, p_project: projectId, p_connection: connectionId,
      p_source_url: String(sourceUrl).slice(0, 2048), p_source_host: String(sourceHost).slice(0, 255), p_repo: repo, p_options: options,
    });
    if (error) throw new Error(error.message);
    return data || { status: 'error' };
  },
  async finish(id, out) {
    check(await adminClient().from('retheme_jobs').update({
      status: 'draft', title: `Re-theme to ${out.result.host}`.slice(0, 200), branch: out.pr.branch, pr_number: out.pr.number, pr_url: out.pr.url,
      verify_mode: out.verifyMode, brand_score: out.brandAfter, brand_before: out.brandBefore, cost_usd: out.costUsd,
      result: out.result, media: out.media, finished_at: new Date().toISOString(),
    }).eq('id', id));
  },
  async fail(id, code) {
    check(await adminClient().from('retheme_jobs').update({ status: 'failed', error: String(code).slice(0, 80), finished_at: new Date().toISOString() }).eq('id', id).eq('status', 'running'));
  },
  async listJobs(userId) {
    const r = await adminClient().from('retheme_jobs').select(JOB_COLUMNS).eq('user_id', userId).order('created_at', { ascending: false }).limit(10);
    check(r);
    return r.data || [];
  },
  async getJob(userId, id) {
    const r = await adminClient().from('retheme_jobs').select(`${JOB_COLUMNS}, workspace_id, error, result, media`).eq('id', id).maybeSingle();
    check(r);
    if (!r.data || !(await workspaceRole(adminClient(), userId, r.data.workspace_id))) return null;
    const { workspace_id, ...job } = r.data;
    return job;
  },
};

async function openBrowserFactory() {
  const [{ chromium }, { installRequestGuard }] = await Promise.all([import('playwright-core'), import('../../../src/crawler.js')]);
  const browser = await getLocalBrowserOptions();
  return chromiumOpener({
    chromium,
    installRequestGuard,
    launchOptions: { ...(browser.executablePath && { executablePath: browser.executablePath }), ...(browser.browserArgs && { args: browser.browserArgs }) },
  });
}

export function defaultDeps() {
  if (!accountsConfigured()) return null;
  let opener = null;
  const env = aiEnv();
  const sel = resolveProvider(env);
  return {
    store: rethemeStore,
    limiter,
    getUser,
    reposConfigured: () => debtSecretConfigured(),
    decryptToken,
    redact,
    github: (token) => createGitHub({ token }),
    ai: sel ? createAI({ ...sel, env }) : null,
    verify: {
      backend: sandboxBackend(process.env),
      openBrowser: async (o) => { opener ||= await openBrowserFactory(); return opener(o); },
      cache: process.env.RETHEME_NPM_CACHE || null,
      hide: [process.cwd()],   // the server's own folder (and its .env) is unreadable to repo code
    },
  };
}

export function unavailable() {
  return Response.json({ error: 'Re-theme is unavailable right now.', code: 'accounts_unavailable' }, { status: 503 });
}
