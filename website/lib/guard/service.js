// Route logic for /guard: the page payload, choosing the brand, saving rules.
// The routes do auth and workspace resolution; this does the rest over a
// store, so it stays small and testable.

import { generateRules, sanitizeRules, rulesCounts, STRICTNESS } from './rules.js';
import { tunedFrom } from './store.js';
import { scoreSeries, recurringOffBrand } from './drift.js';
import { usageLine } from './caps.js';
import { githubAppConfig } from './github-app.js';
import { isUuid } from '../vault/files.js';

export const fail = (status, code, error) => Response.json({ error, code }, { status, headers: { 'cache-control': 'no-store' } });
export const ok = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

export function siteUrl(env = process.env) {
  return (env.SITE_URL || 'https://designlang.app').replace(/\/$/, '');
}

/** The setup steps, done or not, in the order the page shows them. */
export function setupSteps({ brand, keys = [], repos = [], monitors = 0 }) {
  return [
    { id: 'brand', done: !!brand?.rules, label: 'Choose the brand' },
    { id: 'editor', done: keys.some((k) => !k.revoked_at), label: 'Connect your AI editor' },
    { id: 'github', done: repos.some((r) => r.enabled), label: 'Guard pull requests' },
    { id: 'site', done: monitors > 0, label: 'Watch the live site' },
  ];
}

/** Everything /guard shows, in one response. */
export async function pagePayload({ db, store, workspaceId, role, plan, env = process.env, now = Date.now() }) {
  const since = new Date(now - 90 * 86400000).toISOString();
  const [brand, projects, repos, installs, usage, checks, site] = await Promise.all([
    store.brandFor(workspaceId),
    db.from('projects').select('id, name, root_url, created_at').eq('workspace_id', workspaceId).order('created_at', { ascending: false }).limit(50).then((r) => r.data || []),
    store.repos(workspaceId),
    store.installations(workspaceId),
    store.usage(workspaceId).catch(() => ({ used: 0, limit: 0 })),
    store.checks(workspaceId, since),
    store.siteScores(workspaceId, since),
  ]);

  let snapshots = [];
  let systems = [];
  let keys = [];
  let monitors = 0;
  if (brand?.project_id) {
    const pid = brand.project_id;
    [snapshots, systems, keys, monitors] = await Promise.all([
      db.from('snapshots').select('id, label, url, created_at').eq('project_id', pid).order('created_at', { ascending: false }).limit(20).then((r) => r.data || []),
      db.from('system_list').select('id, name, updated_at').eq('project_id', pid).order('updated_at', { ascending: false }).limit(20).then((r) => r.data || []),
      db.from('context_keys').select('id, label, key_prefix, created_at, last_used_at, revoked_at').eq('project_id', pid).is('revoked_at', null).order('created_at', { ascending: false }).limit(20).then((r) => r.data || []),
      db.from('monitors').select('id', { count: 'exact', head: true }).eq('project_id', pid).then((r) => r.count || 0),
    ]);
  }
  const rules = brand?.rules ? sanitizeRules(brand.rules) : null;
  const gh = githubAppConfig(env);
  const prChecks = checks.filter((c) => c.kind !== 'fix');
  const last30 = prChecks.filter((c) => new Date(c.created_at).getTime() > now - 30 * 86400000 && c.score != null);
  return {
    workspace: { id: workspaceId, role, plan },
    brand: brand ? {
      projectId: brand.project_id, snapshotId: brand.snapshot_id, systemId: brand.system_id, strictness: brand.strictness,
      alertThreshold: brand.alert_threshold, alertSlack: brand.alert_slack, alertEmail: brand.alert_email,
      siteScore: brand.site_score, siteScoredAt: brand.site_scored_at, updatedAt: brand.updated_at,
      rules, counts: rules ? rulesCounts(rules) : null,
    } : null,
    projects, snapshots, systems, keys,
    repos, installations: installs,
    github: { configured: !!gh, slug: gh?.slug || null },
    usage: { ...usage, line: usageLine(usage) },
    scores: {
      repos: last30.length ? Math.round(last30.reduce((n, c) => n + c.score, 0) / last30.length) : null,
      site: site[0]?.score ?? brand?.site_score ?? null,
      checks30: last30.length,
    },
    series: scoreSeries({ checks, site, days: 30, now }),
    offBrand: recurringOffBrand({ checks: prChecks, site }),
    activity: checks.slice(0, 15).map(({ findings, ...c }) => c),
    steps: setupSteps({ brand, keys, repos, monitors }),
    mcpUrl: `${siteUrl(env)}/api/mcp`,
    siteUrl: siteUrl(env),
  };
}

/**
 * chooseBrand: set (or change) the workspace brand and regenerate its rules.
 * Keeps hand edits (banned values, logo notes) when only regenerating.
 */
export async function chooseBrand({ store, workspaceId, userId, body, previous }) {
  const projectId = body?.project;
  if (!isUuid(projectId)) return { error: [400, 'bad_project', 'Pick a project.'] };
  let snapshot = null;
  if (body.snapshot != null) {
    if (!isUuid(body.snapshot)) return { error: [400, 'bad_snapshot', 'Invalid snapshot.'] };
    snapshot = await store.snapshotData(body.snapshot);
    if (!snapshot || snapshot.project_id !== projectId) return { error: [404, 'snapshot_not_found', 'That snapshot is not in this project.'] };
  } else {
    snapshot = await store.latestSnapshot(projectId);
    if (!snapshot) return { error: [409, 'no_snapshot', 'This project has no snapshot yet. Read the site and save a snapshot first.'] };
  }
  if (snapshot.workspace_id && snapshot.workspace_id !== workspaceId) return { error: [404, 'snapshot_not_found', 'That snapshot is not in this workspace.'] };

  let systemRow = null;
  if (body.system != null) {
    if (!isUuid(body.system)) return { error: [400, 'bad_system', 'Invalid token system.'] };
    systemRow = await store.systemRow(body.system);
    if (!systemRow || systemRow.project_id !== projectId) return { error: [404, 'system_not_found', 'That token system is not in this project.'] };
  }
  const bundle = await store.bundle(snapshot.id).catch(() => null);
  const fresh = generateRules({ snapshot: snapshot.data, tuned: tunedFrom(systemRow), bundle, source: { snapshotId: snapshot.id, systemId: systemRow?.id || null } });
  // Hand-written parts survive a regenerate.
  const prev = previous?.rules ? sanitizeRules(previous.rules) : null;
  if (prev && body.keepEdits !== false) {
    fresh.banned = prev.banned;
    if (prev.logo.notes.length || prev.logo.clearSpace) fresh.logo = prev.logo;
    fresh.tolerance = prev.tolerance;
  }
  const rules = sanitizeRules(fresh);
  const saved = await store.saveBrand({
    workspace_id: workspaceId, project_id: projectId, snapshot_id: snapshot.id, system_id: systemRow?.id || null,
    rules, updated_by: userId, ...(previous ? {} : { strictness: 'warn' }),
  });
  return { brand: saved, rules };
}

/** Save edits from the rules editor and the settings. */
export async function saveRules({ store, workspaceId, userId, body, previous }) {
  if (!previous) return { error: [409, 'no_brand', 'Choose the brand first.'] };
  const patch = { workspace_id: workspaceId, updated_by: userId };
  if (body.rules) {
    const rules = sanitizeRules({ ...body.rules, source: previous.rules?.source, generatedAt: previous.rules?.generatedAt, editedAt: new Date().toISOString() });
    if (!rules.palette.length) return { error: [400, 'empty_palette', 'Keep at least one brand colour.'] };
    patch.rules = rules;
  }
  if (body.strictness != null) {
    if (!STRICTNESS.includes(body.strictness)) return { error: [400, 'bad_strictness', 'Strictness is warn or block.'] };
    patch.strictness = body.strictness;
  }
  if (body.alertThreshold != null) {
    const n = Number(body.alertThreshold);
    if (!Number.isInteger(n) || n < 0 || n > 100) return { error: [400, 'bad_threshold', 'The alert threshold is 0 to 100.'] };
    patch.alert_threshold = n;
  }
  for (const [k, col] of [['alertSlack', 'alert_slack'], ['alertEmail', 'alert_email']]) if (typeof body[k] === 'boolean') patch[col] = body[k];
  if (!patch.rules) patch.rules = sanitizeRules(previous.rules);
  const saved = await store.saveBrand(patch);
  return { brand: saved };
}
