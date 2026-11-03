// Request handling for re-theme. Pure over injected deps (deps.js wires the
// real ones), so the whole flow, allowance and failure paths included, is
// tested with fakes: no Next, Supabase, GitHub, Chromium or model.
//
//   GET  /api/retheme?project=<id>[&mode=]  allowance, connections, the theme preview
//   POST /api/retheme { project, connection_id, options }  -> text/event-stream
//   GET  /api/retheme/<id>                   one run with its result
//
// Re-themes are not paid in credits. Each plan has a monthly allowance
// (JOB_LIMITS.rethemes) per workspace, and only a run that opened a pull
// request counts: a failure, or a run with nothing to change, is marked failed
// and gives its slot back.

import { sseEvent } from '../assistant/sse.js';
import { JOB_LIMITS } from '../plan.js';
import { parseRepo, GitHubError } from '../debt/github.js';
import { planRetheme, unmappedTokens, publicTheme, themeFromSnapshot, normalizeOptions } from '../../../src/retheme/index.js';
import { hostedFontResolver } from './fonts.js';
import { rethemeChat } from './ai.js';
import { mapTokens, writeSummary } from './assist.js';
import { readTarGz, textFiles, ArchiveError } from './tar.js';
import { verifyApp, verifyKit, VerifyFallback } from './verify.js';
import { openRethemePr } from './pr.js';
import { thumb } from '../kit/fidelity.js';

export const RUN_TIMEOUT_MS = 600_000;
export const RATE = { perHour: 6 };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const JSON_HEADERS = { 'content-type': 'application/json', 'cache-control': 'no-store' };
const json = (body, status = 200, extra = {}) => new Response(JSON.stringify(body), { status, headers: { ...JSON_HEADERS, ...extra } });
const fail = (status, code, error, extra) => json({ error, code, ...extra }, status);

export const limitFor = (plan) => JOB_LIMITS[plan]?.rethemes ?? 0;

export function allowanceOf(plan, used) {
  const limit = limitFor(plan);
  return { plan, used, limit, left: Math.max(0, limit - used) };
}

export const allowanceText = (a) => (a.limit ? `${a.left} of ${a.limit} re-theme${a.limit === 1 ? '' : 's'} left this month` : 'Re-themes are part of Pro');

async function signedIn(request, deps) {
  const user = await deps.getUser(request);
  return user ? { user } : { response: fail(401, 'sign_in', 'Sign in to re-theme your app.') };
}

async function readJson(request) {
  try {
    const text = await request.text();
    if (text.length > 4096) return null;
    return JSON.parse(text || '{}');
  } catch {
    return null;
  }
}

/** The preview theme for a snapshot: only values the page draws with. */
export function previewOf(snapshot, options = {}) {
  const t = publicTheme(themeFromSnapshot(snapshot, { mode: options.mode || null }));
  const font = (role) => (t.fonts[role] ? hostedFontResolver(t.fonts[role], role) : null);
  const fonts = Object.fromEntries(['sans', 'heading', 'mono'].map((r) => [r, font(r)]).filter(([, f]) => f).map(([r, f]) => [r, { source: f.source, family: f.family, same: f.same, cssUrl: f.google?.cssUrl || null }]));
  return { host: t.host, mode: t.mode, siteDark: t.siteDark, root: t.root, light: t.light, dark: t.dark, radius: t.radius, radiusWhy: t.radiusWhy, componentRadius: t.componentRadius, fonts, contrast: t.contrast };
}

// GET /api/retheme?project=
export async function handleInfo(request, deps) {
  const s = await signedIn(request, deps);
  if (s.response) return s.response;
  const params = new URL(request.url).searchParams;
  const project = params.get('project') || '';
  try {
    const [connections, projects, jobs] = await Promise.all([
      deps.store.connections(s.user.id), deps.store.projects(s.user.id), deps.store.listJobs(s.user.id),
    ]);
    const out = {
      connections, projects, jobs,
      available: { repos: deps.reposConfigured(), ai: !!deps.ai, appVerify: !!deps.verify.backend },
      allowance: null, source: null, preview: null,
    };
    if (UUID.test(project)) {
      const src = await deps.store.loadSource(s.user.id, project);
      if (!src) return fail(404, 'project_not_found', 'Project not found.');
      const plan = await deps.store.planOf(s.user.id, src.workspaceId);
      out.allowance = allowanceOf(plan, await deps.store.used(src.workspaceId));
      out.allowance.text = allowanceText(out.allowance);
      out.source = { project, url: src.url, host: src.host, hasSnapshot: !!src.snapshot };
      if (src.snapshot) out.preview = previewOf(src.snapshot, { mode: params.get('mode') });
    }
    return json(out);
  } catch {
    return fail(503, 'unavailable', 'Could not load re-theme. Try again in a minute.');
  }
}

// GET /api/retheme/:id
export async function handleGet(request, deps, id) {
  const s = await signedIn(request, deps);
  if (s.response) return s.response;
  if (!UUID.test(String(id))) return fail(404, 'not_found', 'Re-theme not found.');
  try {
    const job = await deps.store.getJob(s.user.id, id);
    return job ? json(job) : fail(404, 'not_found', 'Re-theme not found.');
  } catch {
    return fail(503, 'unavailable', 'Could not load the re-theme. Try again in a minute.');
  }
}

const STAGE = {
  read: 'Reading the repository',
  plan: 'Planning the re-theme',
  verify: 'Rendering before and after',
  pr: 'Opening the draft pull request',
};

/**
 * The run. Returns the finished record or throws an Error with .code.
 */
export async function executeRetheme({ deps, user, src, conn, token, repo, options, signal, emit }) {
  const gh = deps.github(token);
  emit({ type: 'stage', stage: 'read', text: STAGE.read });
  const info = await gh.repo(repo);
  if (info.archived || info.disabled) throw Object.assign(new Error('This repository is archived, so a pull request cannot be opened.'), { code: 'repo_archived' });
  if (!info.canPush) throw Object.assign(new Error('The token cannot write to this repository.'), { code: 'no_write' });
  const base = info.defaultBranch;
  const head = await gh.branchHead(repo, base);
  const archive = await gh.tarball(repo, head.commitSha, { maxBytes: deps.limits?.archiveBytes });
  const { entries, skipped: unsafe } = readTarGz(archive, deps.limits?.tar ? { limits: deps.limits.tar } : undefined);
  const files = textFiles(entries);
  emit({ type: 'progress', stage: 'read', files: files.size, skipped: unsafe.length, base });
  if (signal?.aborted) throw Object.assign(new Error('The run took too long.'), { code: 'timeout' });

  emit({ type: 'stage', stage: 'plan', text: STAGE.plan });
  const chat = rethemeChat(deps.ai);
  const first = planRetheme({ files, snapshot: src.snapshot, options, resolveFont: hostedFontResolver });
  let plan = first;
  const unmapped = unmappedTokens(files, first.stack);
  let mapped = { mapping: {}, used: false };
  if (unmapped.length && chat) {
    mapped = await mapTokens(chat, unmapped, { signal });
    if (Object.keys(mapped.mapping).length) plan = planRetheme({ files, snapshot: src.snapshot, options, resolveFont: hostedFontResolver, mapping: mapped.mapping });
  }
  emit({
    type: 'progress', stage: 'plan', stack: { framework: plan.stack.framework, styling: plan.stack.styling, tailwind: plan.stack.tailwind, shadcn: !!plan.stack.shadcn },
    commits: plan.commits.map((c) => ({ key: c.key, title: c.title, files: c.changes.length })), mapped: Object.keys(mapped.mapping).length,
  });
  if (plan.empty) throw Object.assign(new Error(plan.skipped[0]?.why || 'Nothing in this repo could be re-themed safely.'), { code: 'nothing_to_change' });

  emit({ type: 'stage', stage: 'verify', text: STAGE.verify });
  let verify;
  try {
    verify = await verifyApp({ entries, plan, backend: deps.verify.backend, openBrowser: deps.verify.openBrowser, cache: deps.verify.cache, hide: deps.verify.hide, emit: (e) => emit({ type: 'progress', stage: 'verify', step: e.stage }) });
  } catch (err) {
    if (!(err instanceof VerifyFallback)) throw Object.assign(new Error('The renders could not be made.'), { code: 'verify_failed', cause: err });
    emit({ type: 'progress', stage: 'verify', fallback: err.reason });
    verify = await verifyKit({ files, plan, openBrowser: deps.verify.openBrowser, reason: fallbackText(err.reason) });
  }
  const routes = verify.routes.map((r) => ({ route: r.route, before: r.before.match, after: r.after.match, changedPct: r.changedPct }));
  emit({ type: 'progress', stage: 'verify', mode: verify.mode, routes });
  if (signal?.aborted) throw Object.assign(new Error('The run took too long.'), { code: 'timeout' });

  emit({ type: 'stage', stage: 'pr', text: STAGE.pr });
  const avg = (side) => {
    const xs = routes.map((r) => r[side].score).filter((x) => x != null);
    return xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null;
  };
  const brandAfter = avg('after');
  const brandBefore = avg('before');
  const summary = await writeSummary(chat, {
    host: plan.theme.host, stack: `${plan.stack.framework} / ${plan.stack.styling}`, tokens: plan.commits.reduce((n, c) => n + c.changes.reduce((m, ch) => m + (ch.details?.length || 1), 0), 0),
    files: plan.files.length, fonts: Object.values(plan.fonts).map((f) => f.family).join(' and ') || null, brandBefore, brandAfter, verifyMode: verify.mode,
    commits: plan.commits.map((c) => c.title), skipped: plan.skipped.map((s) => s.what).slice(0, 10),
  }, { signal });
  const pr = await openRethemePr({ gh, repo, base, head, plan, verify, summary: summary.text, now: deps.now?.() || new Date() });

  const media = {};
  for (const r of verify.routes.slice(0, 5)) media[r.route] = { before: await thumb(r.before.png, { width: 480 }), after: await thumb(r.after.png, { width: 480 }) };
  return {
    pr,
    brandBefore,
    brandAfter,
    verifyMode: verify.mode,
    costUsd: chat?.spent() ?? 0,
    media,
    result: {
      host: plan.theme.host, base, branch: pr.branch, stack: plan.stack.styling, framework: plan.stack.framework,
      commits: plan.commits.map((c) => ({ key: c.key, title: c.title, files: c.changes.map((ch) => ch.path) })),
      fonts: plan.fonts, skipped: plan.skipped.slice(0, 20), notes: plan.notes, routes, verify: { mode: verify.mode, reason: verify.reason || null },
      ai: { mapped: Object.keys(mapped.mapping).length, summary: summary.used }, unsafeFiles: unsafe.length,
    },
  };
}

export function fallbackText(reason) {
  return ({
    no_sandbox: 'running repository code is switched off on this server, so the sample components were rendered instead',
    unsupported_framework: 'only Next and Vite apps are built',
    monorepo: 'the app is inside a monorepo',
    install_refused: 'package.json has dependencies that are not from the npm registry',
    install_failed: 'npm install failed in the sandbox', install_timeout: 'npm install took too long',
    build_failed: 'the build failed in the sandbox', build_timeout: 'the build took too long',
    serve_failed: 'the built app did not start', too_large: 'the install was larger than the disk limit',
  })[reason] || 'the app could not be run';
}

const ERRORS = {
  nothing_to_change: null,
  repo_too_large: 'The repository is larger than the re-theme limit.',
  bad_archive: 'The repository archive could not be read.',
  timeout: 'The run took too long.',
  verify_failed: 'The before and after renders could not be made.',
};

// POST /api/retheme
export async function handleRun(request, deps) {
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'POST' } });
  const s = await signedIn(request, deps);
  if (s.response) return s.response;
  const body = await readJson(request);
  if (!UUID.test(String(body?.project))) return fail(400, 'bad_project', 'Pick a saved project as the source.');
  if (!UUID.test(String(body?.connection_id))) return fail(400, 'bad_connection', 'Connect a repository first.');
  const options = normalizeOptions(body?.options || {});
  const userId = s.user.id;

  const rate = deps.limiter.take(`retheme-hr:${userId}`, RATE.perHour, 3_600_000);
  if (!rate.allowed) return fail(429, 'rate_limited', 'You have started a lot of re-themes this hour. Try again later.');
  if (!deps.reposConfigured()) return fail(503, 'not_configured', 'Repo connections are not set up on this server yet.');

  let src;
  let conn;
  try {
    [src, conn] = await Promise.all([deps.store.loadSource(userId, body.project), deps.store.connection(userId, body.connection_id)]);
  } catch { return fail(503, 'unavailable', 'Could not load the project. Try again in a minute.'); }
  if (!src) return fail(404, 'project_not_found', 'Project not found.');
  if (!src.snapshot) return fail(404, 'no_snapshot', 'This project has no snapshot yet. Read the site first.');
  if (!conn) return fail(404, 'not_found', 'Connection not found.');
  const repo = parseRepo(conn.repo);
  if (!repo) return fail(400, 'bad_repo', 'The stored repository name is not valid.');

  const planKey = await deps.store.planOf(userId, src.workspaceId);
  const limit = limitFor(planKey);
  if (!limit) return fail(402, 'pro_only', 'Re-themes are part of Pro: 5 re-theme pull requests a month. The local version is free: npx designlang retheme <url> --dir .');

  let token;
  try { token = deps.decryptToken(conn.token_enc, { userId, repo: conn.repo }); } catch {
    return fail(409, 'decrypt_failed', 'The stored token could not be read. Disconnect and reconnect the repo.');
  }

  let slot;
  try {
    slot = await deps.store.start({ userId, workspaceId: src.workspaceId, limit, projectId: body.project, connectionId: conn.id, sourceUrl: src.url, sourceHost: src.host, repo: repo.full, options });
  } catch { return fail(503, 'unavailable', 'Could not start the re-theme. Try again in a minute.'); }
  if (slot.status === 'limit') {
    const a = allowanceOf(planKey, slot.used);
    return fail(402, 'retheme_limit', `You have used this month's ${a.limit} re-themes. They reset on the 1st (UTC).`, { allowance: { ...a, text: allowanceText(a) } });
  }
  if (slot.status === 'busy') return fail(409, 'retheme_busy', 'You already have a re-theme running. Wait for it to finish.');
  if (slot.status !== 'ok') return fail(403, 'forbidden', 'You cannot start re-themes in this workspace.');
  const jobId = slot.id;
  const allowance = allowanceOf(planKey, slot.used);

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj) => { try { controller.enqueue(encoder.encode(sseEvent(obj))); } catch { /* client left; the run carries on */ } };
      send({ type: 'meta', id: jobId, repo: repo.full, host: src.host, allowance: { ...allowance, text: allowanceText(allowance) } });
      const controllerAbort = new AbortController();
      const timer = setTimeout(() => controllerAbort.abort(), deps.timeoutMs ?? RUN_TIMEOUT_MS);
      try {
        const out = await executeRetheme({ deps, user: s.user, src, conn, token, repo, options, signal: controllerAbort.signal, emit: send });
        await deps.store.finish(jobId, out);
        await deps.store.touchConnection(conn.id).catch(() => {});
        const after = allowanceOf(planKey, slot.used + 1);
        send({
          type: 'done', id: jobId, pr: { number: out.pr.number, url: out.pr.url, branch: out.pr.branch, draft: out.pr.draft },
          brand: { before: out.brandBefore, after: out.brandAfter }, verifyMode: out.verifyMode, media: out.media, result: out.result,
          allowance: { ...after, text: allowanceText(after) },
        });
      } catch (err) {
        const code = err instanceof GitHubError || err instanceof ArchiveError ? err.code : err?.code || 'retheme_failed';
        await Promise.resolve(deps.store.fail(jobId, code)).catch(() => {});
        if (!err?.code && !(err instanceof GitHubError)) console.error('[retheme] run failed', deps.redact(err?.message || '', token));
        const message = err instanceof GitHubError || err?.code === 'nothing_to_change' || err?.code === 'no_write' || err?.code === 'repo_archived'
          ? deps.redact(err.message, token) : ERRORS[code] || 'The re-theme could not be finished.';
        send({ type: 'error', code, error: `${message} No pull request was opened, so this run does not count toward your ${allowance.limit} re-themes.`, counted: false, allowance: { ...allowance, text: allowanceText(allowance) } });
      } finally {
        clearTimeout(timer);
        try { controller.close(); } catch { /* already closed */ }
      }
    },
  });
  return new Response(stream, { status: 200, headers: { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store, no-transform', 'x-accel-buffering': 'no' } });
}
