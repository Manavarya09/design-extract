// One monitor check, start to finish (plan section 8, "A monitor's flow").
// Every side effect goes through `deps`, so worker.test.mjs runs the whole
// flow against fakes. The real deps live in deps.mjs.

import {
  isConfirmRun, decideCheck, failureTransition, nextRunAfterSuccess, snapshotHash, robotsAllows, needsRebaseline,
} from '../lib/monitor-logic.js';
import { buildSummary, diffUrl } from '../lib/alerts.js';
import { buildAlertMessage } from '../lib/integrations/slack.js';

function pathOf(url) {
  try { const u = new URL(url); return u.pathname + u.search; } catch { return '/'; }
}

/**
 * Run one claimed monitor. Never throws: failures are recorded on the row.
 * Returns the outcome string, for logging and tests.
 */
export async function runCheck(monitor, deps) {
  const now = deps.now();
  const confirming = isConfirmRun(monitor, now);
  let runId = null;

  const fail = async (error, { releaseRun = true } = {}) => {
    if (runId && releaseRun) await deps.releaseCredits(runId).catch((e) => deps.log('release failed', e.message));
    const t = failureTransition(monitor, now);
    const message = String(error?.message || error).slice(0, 300);
    await deps.insertCheck({ monitor_id: monitor.id, outcome: 'failed', change_keys: [], note: message });
    await deps.updateMonitor(monitor.id, {
      consecutive_failures: t.consecutive_failures, failing_since: t.failing_since, status: t.status,
      next_run_at: t.next_run_at.toISOString(), last_checked_at: new Date(now).toISOString(), last_error: message,
    });
    if (t.emailUser) await deps.notify('failing', { monitor, error: message });
    if (t.pausedForGood) await deps.notify('paused', { monitor });
    return 'failed';
  };

  // 1. The address must still be public, checked now and not only at creation.
  const safe = await deps.assertPublicUrl(monitor.url);
  if (!safe.ok) return fail(`blocked: ${safe.reason || 'address is not public'}`, { releaseRun: false });

  // 2. robots.txt. A Disallow for our user agent pauses the monitor.
  const robots = await deps.fetchRobots(monitor.url).catch(() => null);
  if (!robotsAllows(robots, pathOf(monitor.url))) {
    const note = 'robots.txt does not allow the designlang bot';
    await deps.insertCheck({ monitor_id: monitor.id, outcome: 'failed', change_keys: [], note });
    await deps.updateMonitor(monitor.id, {
      status: 'paused', pending: null, last_error: note, last_checked_at: new Date(now).toISOString(),
    });
    await deps.notify('paused', { monitor, reason: `The site's robots.txt asks the designlang bot not to visit ${monitor.url}, so we stopped checking it.` });
    return 'robots';
  }

  // 3. Credits: 1 per scheduled check, none for the confirm re-run.
  if (!confirming) {
    const claim = await deps.claimCredits(monitor);
    if (claim.billed === 'quota' || claim.billed === 'denied') {
      const status = claim.billed === 'quota' ? 'quota' : 'paused';
      const n = await deps.pauseWorkspaceMonitors(monitor.workspace_id, status);
      if (n > 0) await deps.notify(claim.billed === 'quota' ? 'quota' : 'plan_ended', { monitor, count: n });
      return claim.billed;
    }
    if (claim.error) return fail(`could not claim credits: ${claim.error}`, { releaseRun: false });
    runId = claim.run_id;
  }

  // 4. Extract with the request guard, the bot user agent and a screenshot.
  let snapshot;
  let design = null;
  let shot = null;
  try {
    const res = await deps.extract(monitor.url);
    shot = res.shot || null;
    design = res.design;
    snapshot = deps.toSnapshot(res.design, { url: monitor.url, viewport: { w: 1440, h: 900 } });
  } catch (err) {
    return fail(err);
  }
  const hash = snapshotHash(snapshot);

  try {
    // 5. Diff against the last stored snapshot and decide.
    const last = monitor.last_snapshot_id ? await deps.loadSnapshot(monitor.last_snapshot_id) : null;
    const checkedAt = new Date(now).toISOString();
    const done = { last_checked_at: checkedAt, consecutive_failures: 0, failing_since: null, last_error: null };
    const resetStatus = monitor.status === 'failing' ? { status: 'active' } : {};

    if (!last) {
      // First check ever (or the baseline was pruned): store it, alert nothing.
      const id = await store(deps, monitor, snapshot, hash, shot, runId);
      if (deps.guardDrift) await deps.guardDrift({ monitor, snapshotId: id, snapshot });
      await deps.insertCheck({ monitor_id: monitor.id, outcome: 'changed', snapshot_id: id, change_keys: [], note: 'baseline snapshot' });
      await deps.updateMonitor(monitor.id, {
        ...done, ...resetStatus, pending: null, last_snapshot_id: id, next_run_at: nextRunAfterSuccess(monitor, now).toISOString(),
      });
      return 'baseline';
    }

    const diff = hash === last.content_hash
      ? { score: 0, severity: 'none', changes: [], suppressed: [] }
      : deps.diffSnapshots(last.data, snapshot);
    const recent = await deps.recentChecks(monitor.id);
    const d = decideCheck({ monitor, diff, recentChecks: recent, now, rebaseline: needsRebaseline(last.data, snapshot) });

    let snapshotId = null;
    if (d.store) {
      snapshotId = await store(deps, monitor, snapshot, hash, shot, runId);
      // Brand Guard: score the live site against the workspace brand (never throws).
      if (deps.guardDrift) await deps.guardDrift({ monitor, snapshotId, snapshot });
      // Docs sites of the project take the new snapshot; a confirmed change also goes on their changelog page.
      if (deps.refreshDocs) {
        await deps.refreshDocs({
          projectId: monitor.project_id, snapshotId, data: snapshot, design, source: 'monitor', diff: d.alert ? diff : null,
        });
      }
      if (d.alert) {
        await deps.insertAlert({
          user_id: monitor.user_id, monitor_id: monitor.id, from_snapshot: last.id, to_snapshot: snapshotId,
          severity: d.alert.severity, summary: buildSummary(d.alert, monitor.url),
        });
        // And to Slack, when the user connected it (never throws).
        if (deps.notifySlack) {
          await deps.notifySlack(monitor.user_id, 'alert', buildAlertMessage({
            summary: buildSummary(d.alert, monitor.url), severity: d.alert.severity, url: monitor.url,
            diffUrl: diffUrl(deps.siteUrl, monitor.project_id, last.id, snapshotId),
          }));
        }
        // A confirmed change also goes on the project's public changelog, if it has one.
        if (deps.publishChange) {
          await deps.publishChange({
            projectId: monitor.project_id, fromSnapshot: last.id, toSnapshot: snapshotId, diff, occurredAt: now,
          });
        }
      }
    }
    await deps.insertCheck({
      monitor_id: monitor.id, outcome: d.outcome, drift_score: diff.score, snapshot_id: snapshotId,
      change_keys: d.allKeys, note: d.note,
    });
    await deps.updateMonitor(monitor.id, {
      ...done, ...resetStatus, pending: d.pending,
      ...(snapshotId && { last_snapshot_id: snapshotId }),
      next_run_at: (d.nextRunAt || nextRunAfterSuccess(monitor, now)).toISOString(),
    });
    return d.outcome;
  } catch (err) {
    return fail(err);
  }
}

async function store(deps, monitor, snapshot, hash, shot, runId) {
  const id = await deps.saveSnapshot({
    user: monitor.user_id, project: monitor.project_id, url: monitor.url, data: snapshot, hash, run: runId,
  });
  if (shot) await deps.writeShot(id, shot).catch((e) => deps.log('screenshot not saved', e.message));
  return id;
}
