// GitHub App webhooks for Brand Guard: signature check, replay protection,
// and the three flows (run a check, push a fix, keep installations in sync).
//
// Everything with a side effect goes through `deps` (store, github, clock), so
// the tests drive the real flow with fakes. The route answers GitHub at once
// and runs the work afterwards (next/server `after`), because GitHub gives a
// webhook ten seconds.

import { createHmac, timingSafeEqual } from 'node:crypto';
import { parseRepo, FIX_ACTION, GitHubError } from './github-app.js';
import { runPrCheck, publishCheck, skippedResult } from './pr-check.js';
import { planFixCommit, pushFixCommit, FixRefused } from './fix.js';
import { sanitizeRules } from './rules.js';

export const MAX_BODY = 5 * 1024 * 1024; // GitHub caps payloads at 25 MB; ours are small
const PR_ACTIONS = new Set(['opened', 'synchronize', 'reopened', 'ready_for_review']);

/** Constant-time check of X-Hub-Signature-256 over the raw body. */
export function verifySignature(secret, rawBody, header) {
  if (!secret || typeof header !== 'string' || !/^sha256=[0-9a-f]{64}$/.test(header)) return false;
  const want = Buffer.from(`sha256=${createHmac('sha256', secret).update(rawBody).digest('hex')}`);
  const got = Buffer.from(header);
  return want.length === got.length && timingSafeEqual(want, got);
}

export function sign(secret, rawBody) {
  return `sha256=${createHmac('sha256', secret).update(rawBody).digest('hex')}`;
}

// ---- install state (the link from a workspace to an installation) ------------------

const stateKey = (secret) => createHmac('sha256', String(secret)).update('designlang-guard-install-state-v1').digest();

/** A signed, expiring `state` for the install link: binds the workspace and user. */
export function signState({ workspaceId, userId, secret, now = Date.now(), ttlMs = 30 * 60 * 1000 }) {
  const body = Buffer.from(JSON.stringify({ w: workspaceId, u: userId, e: now + ttlMs })).toString('base64url');
  const mac = createHmac('sha256', stateKey(secret)).update(body).digest('base64url');
  return `${body}.${mac}`;
}

export function verifyState(state, { secret, now = Date.now() }) {
  const [body, mac] = String(state || '').split('.');
  if (!body || !mac) return null;
  const want = createHmac('sha256', stateKey(secret)).update(body).digest('base64url');
  if (want.length !== mac.length || !timingSafeEqual(Buffer.from(want), Buffer.from(mac))) return null;
  try {
    const s = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (typeof s.e !== 'number' || s.e < now) return null;
    return { workspaceId: String(s.w), userId: String(s.u) };
  } catch { return null; }
}

/**
 * May this user's workspace claim this installation? The installation must
 * have been announced by a signed webhook, be unclaimed (or already this
 * workspace's), be recent, and, when the user signed in with GitHub, have been
 * installed by that same GitHub account.
 */
export function claimDecision(inst, { workspaceId, githubUserId = null, now = Date.now(), maxAgeMs = 24 * 3600 * 1000 }) {
  if (!inst) return { ok: false, code: 'unknown_installation' };
  if (inst.workspace_id && inst.workspace_id !== workspaceId) return { ok: false, code: 'claimed_elsewhere' };
  if (inst.workspace_id === workspaceId) return { ok: true, already: true };
  if (now - new Date(inst.created_at).getTime() > maxAgeMs) return { ok: false, code: 'too_old' };
  // Fail closed: only the GitHub account that installed the App can link it.
  if (githubUserId == null) return { ok: false, code: 'github_required' };
  if (inst.sender_id == null || String(inst.sender_id) !== String(githubUserId)) return { ok: false, code: 'other_installer' };
  return { ok: true };
}

// ---- flows ------------------------------------------------------------------------------

const repoOf = (payload) => {
  const r = parseRepo(payload?.repository?.full_name);
  const id = Number(payload?.repository?.id);
  return r && Number.isSafeInteger(id) ? { ...r, id } : null;
};

const reposList = (arr) => (Array.isArray(arr) ? arr : [])
  .map((r) => ({ id: Number(r?.id), full_name: parseRepo(r?.full_name)?.full || null }))
  .filter((r) => Number.isSafeInteger(r.id) && r.full_name);

/** Run (or re-run) the brand check for one PR head. */
export async function runGuardCheck({ deps, installationId, repo, prNumber, headSha }) {
  const link = await deps.store.repoLink(installationId, repo.id);
  if (!link?.workspace_id) return { skipped: 'not_linked' };
  if (!link.enabled) return { skipped: 'disabled' };

  const gh = await deps.github.repoClient(installationId, repo, 'check');
  const run = await gh.createCheckRun({ headSha, detailsUrl: `${deps.siteUrl}/guard`, externalId: `${link.workspace_id}` });
  try {
    const brand = await deps.store.brandFor(link.workspace_id);
    if (!brand?.rules) { await publishCheck(gh, run.id, skippedResult('no_brand', deps.siteUrl)); return { skipped: 'no_brand', checkRunId: run.id }; }
    const claim = await deps.store.claimCheck(link.workspace_id, repo.full, prNumber, headSha);
    if (!claim?.ok) {
      await publishCheck(gh, run.id, skippedResult(claim?.reason || 'cap', deps.siteUrl));
      return { skipped: claim?.reason || 'cap', checkRunId: run.id };
    }
    const pr = await gh.pull(prNumber);
    if (pr.head.sha !== headSha) {
      await publishCheck(gh, run.id, { ...skippedResult('stale'), output: { title: 'Superseded', summary: 'A newer commit is being checked.' } });
      return { skipped: 'stale', checkRunId: run.id };
    }
    const rules = sanitizeRules(brand.rules);
    const strictness = link.strictness || brand.strictness || 'warn';
    const result = await runPrCheck({ gh, pr, rules, strictness, siteUrl: deps.siteUrl });
    await publishCheck(gh, run.id, result);
    await deps.store.recordCheck({
      workspace_id: link.workspace_id, repo: repo.full, pr_number: prNumber, head_sha: headSha, check_run_id: run.id, kind: 'check',
      conclusion: result.conclusion, score: result.score, errors: result.summary.errors, warnings: result.summary.warnings,
      fixable: result.summary.fixable, files: result.files, findings: result.findings, billed: !!claim.billed,
    });
    return { conclusion: result.conclusion, score: result.score, checkRunId: run.id };
  } catch (err) {
    deps.log?.('[guard] check failed', err?.code || '', String(err?.message || err).slice(0, 200));
    await gh.updateCheckRun(run.id, {
      status: 'completed', conclusion: 'neutral',
      output: { title: 'Brand Guard could not finish', summary: 'Something went wrong reading this pull request. Re-run the check to try again; it will not count twice.' },
    }).catch(() => {});
    return { error: err?.code || 'error', checkRunId: run.id };
  }
}

/** The "Fix with designlang" button. */
export async function runFix({ deps, installationId, repo, checkRun }) {
  const prNumber = Number(checkRun?.pull_requests?.[0]?.number);
  const headSha = String(checkRun?.head_sha || '');
  const link = await deps.store.repoLink(installationId, repo.id);
  if (!link?.workspace_id || !link.enabled) return { skipped: 'not_linked' };
  const brand = await deps.store.brandFor(link.workspace_id);
  if (!brand?.rules) return { skipped: 'no_brand' };

  const gh = await deps.github.repoClient(installationId, repo, 'fix');
  const say = (title, summary) => gh.updateCheckRun(checkRun.id, { output: { title, summary } }).catch(() => {});
  if (!Number.isSafeInteger(prNumber) || prNumber <= 0) {
    await say('Fix not applied', 'This check is not attached to a pull request from this repository (pull requests from forks cannot be fixed by the app).');
    return { refused: 'no_pr' };
  }
  try {
    const pr = await gh.pull(prNumber);
    const plan = await planFixCommit({ gh, pr, rules: sanitizeRules(brand.rules), checkedSha: headSha });
    const sha = await pushFixCommit({ gh, pr, plan });
    await say('Fix pushed', `designlang pushed ${sha.slice(0, 7)} to \`${String(pr.head.ref).replace(/`/g, '')}\`: ${plan.fixes} value${plan.fixes === 1 ? '' : 's'} replaced with brand tokens in ${plan.files.length} file${plan.files.length === 1 ? '' : 's'}. A new check runs on that commit.`);
    await deps.store.recordCheck({
      workspace_id: link.workspace_id, repo: repo.full, pr_number: prNumber, head_sha: sha, check_run_id: checkRun.id, kind: 'fix',
      conclusion: null, score: null, errors: 0, warnings: 0, fixable: plan.fixes, files: plan.files.length, findings: [], billed: false,
    });
    return { pushed: sha, fixes: plan.fixes };
  } catch (err) {
    if (err instanceof FixRefused) { await say('Fix not applied', err.message); return { refused: err.code }; }
    deps.log?.('[guard] fix failed', err?.code || '', String(err?.message || err).slice(0, 200));
    await say('Fix not applied', err instanceof GitHubError ? err.message : 'Something went wrong. Nothing was pushed.');
    return { error: err?.code || 'error' };
  }
}

/**
 * handleWebhook({ headers, rawBody, deps }) -> { status, body, work? }
 * headers: a Headers-like object. `work` is a function to run after answering.
 */
export async function handleWebhook({ headers, rawBody, deps }) {
  const h = (k) => headers.get(k);
  if (!deps.config?.webhookSecret) return { status: 503, body: { error: 'Brand Guard GitHub App is not configured.' } };
  if (rawBody.length > MAX_BODY) return { status: 413, body: { error: 'Payload too large.' } };
  if (!verifySignature(deps.config.webhookSecret, rawBody, h('x-hub-signature-256'))) return { status: 401, body: { error: 'Bad signature.' } };

  const delivery = String(h('x-github-delivery') || '');
  if (!/^[A-Za-z0-9-]{8,64}$/.test(delivery)) return { status: 400, body: { error: 'Missing delivery id.' } };
  if (!(await deps.store.recordDelivery(delivery))) return { status: 200, body: { ok: true, duplicate: true } };

  let payload;
  try { payload = JSON.parse(rawBody.toString('utf8')); } catch { return { status: 400, body: { error: 'Bad JSON.' } }; }
  const event = String(h('x-github-event') || '');
  const installationId = Number(payload?.installation?.id);
  const ok = (extra = {}) => ({ status: 202, body: { ok: true, ...extra } });

  if (event === 'ping') return { status: 200, body: { ok: true } };

  if (event === 'installation') {
    if (!Number.isSafeInteger(installationId)) return { status: 400, body: { error: 'No installation.' } };
    const action = payload.action;
    if (action === 'deleted') { await deps.store.deleteInstallation(installationId); return ok(); }
    if (action === 'suspend' || action === 'unsuspend') { await deps.store.suspendInstallation(installationId, action === 'suspend'); return ok(); }
    if (action === 'created' || action === 'new_permissions_accepted') {
      await deps.store.upsertInstallation({
        installation_id: installationId,
        account_login: String(payload.installation?.account?.login || '').slice(0, 100),
        account_type: ['User', 'Organization'].includes(payload.installation?.account?.type) ? payload.installation.account.type : null,
        sender_id: Number.isSafeInteger(Number(payload.sender?.id)) ? Number(payload.sender.id) : null,
      });
      if (payload.repositories) await deps.store.syncRepos(installationId, reposList(payload.repositories), []);
    }
    return ok();
  }

  if (event === 'installation_repositories') {
    if (!Number.isSafeInteger(installationId)) return { status: 400, body: { error: 'No installation.' } };
    await deps.store.syncRepos(installationId, reposList(payload.repositories_added), reposList(payload.repositories_removed));
    return ok();
  }

  const repo = repoOf(payload);
  if (!repo || !Number.isSafeInteger(installationId)) return { status: 200, body: { ok: true, ignored: true } };

  if (event === 'pull_request' && PR_ACTIONS.has(payload.action)) {
    const pr = payload.pull_request;
    const prNumber = Number(pr?.number);
    const headSha = String(pr?.head?.sha || '');
    if (!Number.isSafeInteger(prNumber) || !/^[0-9a-f]{40}$/.test(headSha)) return { status: 400, body: { error: 'Bad pull request.' } };
    if (pr.draft && payload.action !== 'ready_for_review' && deps.config.skipDrafts) return { status: 200, body: { ok: true, ignored: 'draft' } };
    return { ...ok({ queued: 'check' }), work: () => runGuardCheck({ deps, installationId, repo, prNumber, headSha }) };
  }

  if (event === 'check_run') {
    const run = payload.check_run;
    // Only our own check runs.
    if (String(run?.app?.id ?? '') !== String(deps.config.appId)) return { status: 200, body: { ok: true, ignored: 'other_app' } };
    if (payload.action === 'requested_action' && payload.requested_action?.identifier === FIX_ACTION) {
      return { ...ok({ queued: 'fix' }), work: () => runFix({ deps, installationId, repo, checkRun: run }) };
    }
    if (payload.action === 'rerequested') {
      const prNumber = Number(run?.pull_requests?.[0]?.number);
      const headSha = String(run?.head_sha || '');
      if (!Number.isSafeInteger(prNumber) || !/^[0-9a-f]{40}$/.test(headSha)) return { status: 200, body: { ok: true, ignored: 'no_pr' } };
      return { ...ok({ queued: 'check' }), work: () => runGuardCheck({ deps, installationId, repo, prNumber, headSha }) };
    }
  }
  return { status: 200, body: { ok: true, ignored: true } };
}
