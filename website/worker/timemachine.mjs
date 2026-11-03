// One Design Time Machine job, start to finish. Every side effect goes through
// `deps`, so timemachine.test.mjs runs the whole flow against fakes. The real
// deps are in timemachine-deps.mjs.
//
// The job is resumable: the timeline row is written after every capture, so a
// worker that dies mid-job hands it back (lease) and the next claim carries on
// from the first capture it has no entry for.

import { replayUrl, archiveErrorReason, servedTimestamp } from '../lib/timemachine/wayback.js';
import { captureEntry, failedEntry, finalizeTimeline, summarize } from '../lib/timemachine/timeline.js';

const GAP_MS = 1500;               // pause between captures, on top of the request limiter
const STOP_AFTER_THROTTLED = 3;    // this many 429s in a row: the archive wants us gone for now
const RETRY_GAP_MS = 8000;
const TRANSIENT = /ERR_CONNECTION_(REFUSED|RESET|CLOSED)|ERR_EMPTY_RESPONSE|ERR_TIMED_OUT|ECONNRESET|socket hang up/i;

const monthLabel = (date) => {
  const d = new Date(`${date}T00:00:00Z`);
  return `Wayback, ${d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' })}`;
};

/**
 * Run a claimed job. Never throws: the outcome is written on the row.
 * Returns 'done' | 'failed', for logging and tests.
 */
export async function runTimemachineJob(job, deps) {
  const picks = Array.isArray(job.picks) ? job.picks : [];
  const entries = [];
  const snapshots = {};
  let throttled = 0;

  // Carry on from a previous attempt.
  const have = new Map((job.timeline || []).map((e) => [e.ts, e]));
  for (const pick of picks) {
    const e = have.get(pick.ts);
    if (!e) continue;
    entries.push(e);
    if (e.status === 'ok' && e.snapshot_id) {
      const s = await deps.loadSnapshot(e.snapshot_id).catch(() => null);
      if (s) snapshots[e.ts] = s;
      else entries[entries.length - 1] = failedEntry(pick, 'the saved snapshot is gone');
    }
  }

  try {
    for (const pick of picks) {
      if (have.has(pick.ts)) continue;
      const entry = await readCapture(job, pick, deps, snapshots);
      entries.push(entry);
      throttled = entry.error === 'throttled' ? throttled + 1 : 0;
      if (entry.error === 'throttled') entry.error = 'The archive asked us to slow down, so this capture was skipped.';
      await deps.progress(job, entries);
      if (throttled >= STOP_AFTER_THROTTLED) {
        for (const rest of picks.slice(entries.length)) entries.push(failedEntry(rest, 'Skipped: the archive is rate limiting us. Try again later.'));
        break;
      }
      await deps.sleep(GAP_MS);
    }
  } catch (err) {
    return finish(job, deps, entries, snapshots, `stopped: ${err.message}`);
  }
  return finish(job, deps, entries, snapshots, null);
}

async function readCapture(job, pick, deps, snapshots) {
  const url = replayUrl(pick.ts, pick.original);
  const safe = await deps.assertPublicUrl(url);
  if (!safe.ok) return failedEntry(pick, 'blocked: address is not public');

  // One polite look first: status, opt-out pages, and which capture the archive will really serve.
  let served = null;
  try {
    const pre = await deps.preflight(url);
    const reason = archiveErrorReason(pre.status, pre.head);
    if (reason) return failedEntry(pick, reason === 'the archive asked us to slow down' ? 'throttled' : reason);
    served = servedTimestamp(pre.finalUrl);
  } catch (err) {
    return failedEntry(pick, `archive unreachable (${String(err.message).slice(0, 80)})`);
  }

  // The archive drops connections when it is busy (apple.com 2025:
  // ERR_CONNECTION_REFUSED on one capture of eight). One retry after a pause.
  let res;
  for (let attempt = 0; ; attempt++) {
    try {
      res = await deps.extract(url);
      break;
    } catch (err) {
      if (attempt === 0 && TRANSIENT.test(String(err.message))) { await deps.sleep(RETRY_GAP_MS); continue; }
      return failedEntry(pick, String(err.message).slice(0, 160));
    }
  }

  try {
    const servedDate = served ? `${served.slice(0, 4)}-${served.slice(4, 6)}-${served.slice(6, 8)}` : pick.date;
    const snapshot = deps.toSnapshot(res.design, { url: pick.original, capturedAt: `${servedDate}T00:00:00.000Z` });
    const logo = await deps.logoFingerprint(res.shot);
    const id = await deps.saveSnapshot({ job, pick, snapshot, label: monthLabel(servedDate) });
    let hasShot = false;
    if (res.shot) hasShot = await deps.writeImages(job, id, pick.ts, res.shot).catch((e) => { deps.log('images not saved', e.message); return false; });
    snapshots[pick.ts] = snapshot;
    return captureEntry(pick, snapshot, { snapshotId: id, logo, servedTs: served, hasShot });
  } catch (err) {
    return failedEntry(pick, `could not save: ${String(err.message).slice(0, 120)}`);
  }
}

async function finish(job, deps, entries, snapshots, error) {
  const { timeline, rebrands } = finalizeTimeline(entries, snapshots);
  const okEntries = timeline.filter((e) => e.status === 'ok');
  const failed = job.credits - okEntries.length;
  const ok = okEntries.length >= 2;

  // Credits for what was not delivered.
  if (failed > 0 && job.run_id != null) await deps.refund(job.run_id, ok ? failed : job.credits).catch((e) => deps.log('refund failed', e.message));

  if (ok) {
    await deps.pinSnapshots(okEntries.map((e) => e.snapshot_id)).catch((e) => deps.log('pin failed', e.message));
    await deps.replaceOlder(job).catch((e) => deps.log('cleanup failed', e.message));
  }
  await deps.complete(job, {
    status: ok ? 'done' : 'failed',
    timeline, rebrands,
    summary: summarize(timeline, rebrands),
    done_count: okEntries.length,
    failed_count: timeline.length - okEntries.length,
    error: ok ? null : (error || 'Fewer than two captures could be read, so there is no history to show. Your credits were returned.'),
  });
  return ok ? 'done' : 'failed';
}
