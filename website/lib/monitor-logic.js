// Pure scheduling, claim and change-confirmation logic for the monitor
// worker. No I/O, so every rule is unit-tested (monitor-logic.test.js).
// The rules come from docs/plans/2026-11-03-designlang-cloud.md, sections
// 5.3, 6.5, 7.2 and 8.

import { createHash } from 'node:crypto';

export const HOUR = 3600 * 1000;
export const MINUTE = 60 * 1000;
export const CONFIRM_DELAY_MS = 10 * MINUTE;
// A pending candidate older than this is stale (the worker was down); the
// next check starts over instead of confirming against it.
export const PENDING_MAX_AGE_MS = 60 * MINUTE;
// A change must be seen this many times in a row (the scheduled check plus
// free confirm re-runs 10 minutes apart) before it alerts. Each capture is a
// fresh browser, so a 50/50 A/B test survives two sightings a quarter of the
// time but three only an eighth, and flip-backs then hit volatile memory.
export const REQUIRED_SIGHTINGS = 3;
export const JITTER_MAX_MS = 30 * MINUTE;
export const LEASE_MS = 30 * MINUTE;
export const FAILING_AFTER = 3;
export const PAUSE_AFTER_FAILING_MS = 14 * 24 * HOUR;
export const MAX_RETRY_HOURS = 168;
export const ALERT_MIN_SCORE = 5;
export const VOLATILE_WINDOW = 6;
export const VOLATILE_HITS = 3;
export const ALLOWED_INTERVALS = [24, 72, 168];

export function botUserAgent(version) {
  return `designlang/${version || '0'} (+https://designlang.app/bot)`;
}

// ---- scheduling ---------------------------------------------------------

// Stable 0..30 minutes from the monitor id, so one customer's ten monitors
// don't all start together, and a monitor keeps its slot from run to run.
export function jitterMs(monitorId, max = JITTER_MAX_MS) {
  const h = createHash('sha256').update(String(monitorId)).digest();
  return Math.floor((h.readUInt32BE(0) / 0x100000000) * max);
}

export function isValidInterval(hours) {
  return ALLOWED_INTERVALS.includes(Number(hours));
}

// Next scheduled check after a clean run.
export function nextRunAfterSuccess(monitor, now = Date.now()) {
  return new Date(now + monitor.interval_hours * HOUR + jitterMs(monitor.id));
}

// Next check while a candidate waits for its confirm re-run.
export function nextRunForConfirm(now = Date.now()) {
  return new Date(now + CONFIRM_DELAY_MS);
}

// After the nth consecutive failure: interval x1, then x2 and stay at x2
// (never longer than a week).
export function retryDelayHours(intervalHours, failures) {
  const factor = failures <= 1 ? 1 : 2;
  return Math.min(intervalHours * factor, MAX_RETRY_HOURS);
}

// What to write to the monitor row after a failed check. `emailUser` is true
// exactly once per streak, when the monitor crosses into 'failing'.
export function failureTransition(monitor, now = Date.now()) {
  const failures = (monitor.consecutive_failures || 0) + 1;
  const since = monitor.failing_since ? new Date(monitor.failing_since).getTime() : now;
  let status = monitor.status === 'failing' || failures >= FAILING_AFTER ? 'failing' : 'active';
  let emailUser = monitor.status !== 'failing' && failures >= FAILING_AFTER;
  let nextRun = new Date(now + retryDelayHours(monitor.interval_hours, failures) * HOUR + jitterMs(monitor.id));
  let pausedForGood = false;
  if (status === 'failing' && now - since >= PAUSE_AFTER_FAILING_MS) {
    status = 'paused';
    pausedForGood = true;
    nextRun = new Date(now + monitor.interval_hours * HOUR);
  }
  return { consecutive_failures: failures, failing_since: new Date(since).toISOString(), status, next_run_at: nextRun, emailUser, pausedForGood };
}

// ---- claiming -----------------------------------------------------------

// How many due monitors to ask the database for this tick.
export function claimBudget({ running, concurrency, batch = concurrency }) {
  return Math.max(0, Math.min(concurrency - running, batch));
}

// The worker runs 1 or 2 extractions at once (one Chromium each).
export function clampConcurrency(raw) {
  const n = Math.floor(Number(raw));
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(n, 2);
}

// A claimed row is leased until this time; if the worker dies the row is
// claimed again after it. Mirrors claim_due_monitors in the migration.
export function leaseExpiresAt(now = Date.now()) {
  return new Date(now + LEASE_MS);
}

export function isDue(monitor, now = Date.now()) {
  return (monitor.status === 'active' || monitor.status === 'failing')
    && new Date(monitor.next_run_at).getTime() <= now;
}

// Is this check the confirm re-run of a fresh candidate? Those are free.
export function isConfirmRun(monitor, now = Date.now()) {
  const at = monitor?.pending?.at ? new Date(monitor.pending.at).getTime() : NaN;
  return Number.isFinite(at) && now - at <= PENDING_MAX_AGE_MS;
}

// ---- change confirmation (plan section 6.5) -----------------------------

// Change keys seen in at least 3 of the last 6 checks, confirmed or not.
export function volatileKeys(recentChecks) {
  const last = (recentChecks || []).slice(0, VOLATILE_WINDOW); // newest first
  const counts = new Map();
  for (const c of last) {
    for (const k of new Set(c.change_keys || [])) counts.set(k, (counts.get(k) || 0) + 1);
  }
  return [...counts].filter(([, n]) => n >= VOLATILE_HITS).map(([k]) => k).sort();
}

// The default alert rule: any major change, or a drift score of 5 or more.
// A monitor set to 'major' only wants the first.
export function shouldAlert({ changes, score }, minSeverity = 'minor') {
  const major = changes.some((c) => c.severity === 'major');
  if (major) return true;
  if (minSeverity === 'major') return false;
  return score >= ALERT_MIN_SCORE;
}

// Keep only the confirmed changes. When some were dropped the drift score is
// scaled by the share that was kept, since the diff engine scored them all.
export function restrictDiff(diff, keys) {
  const keep = new Set(keys);
  const changes = diff.changes.filter((c) => keep.has(c.key));
  const share = diff.changes.length ? changes.length / diff.changes.length : 1;
  return { changes, score: Math.round(diff.score * share * 100) / 100 };
}

const SEVERITY_RANK = { patch: 1, minor: 2, major: 3 };
export function topSeverity(changes) {
  let best = 'none';
  for (const c of changes) if ((SEVERITY_RANK[c.severity] || 0) > (SEVERITY_RANK[best] || 0)) best = c.severity;
  return best;
}

/**
 * Decide what a finished check means.
 *
 *   monitor      the row (uses .pending and .min_severity)
 *   diff         diffSnapshots(last, candidate): { score, changes[] }
 *   recentChecks monitor_checks rows, newest first, each with change_keys[]
 *   rebaseline   true when the stored snapshot was measured by an older
 *                engine calibration (see needsRebaseline)
 *
 * Returns
 *   outcome   'unchanged' | 'pending' | 'suppressed' | 'changed'
 *   pending   the value to store in monitors.pending (null clears it)
 *   store     true when the candidate should be saved as a new snapshot
 *   alert     { changes, score, severity } when an alert should be created
 *   allKeys   every change key seen (recorded for volatile memory)
 *   note      human reason, shown in the checks list
 *   nextRunAt either the confirm delay or null (use the normal schedule)
 */
export function decideCheck({ monitor, diff, recentChecks = [], now = Date.now(), rebaseline = false }) {
  const allKeys = [...new Set(diff.changes.map((c) => c.key))].sort();

  // The engine now measures differently from the stored snapshot (a parser
  // fix, a better role pick). Any difference may be ours, not the site's, so
  // the candidate becomes the new baseline without an alert, and its keys stay
  // out of volatile memory.
  if (rebaseline && allKeys.length) {
    return {
      allKeys: [], alert: null, store: true, nextRunAt: null, outcome: 'suppressed', pending: null,
      note: `new baseline after an engine update (${allKeys.length} measured differences not alerted)`,
    };
  }
  const volatile = new Set(volatileKeys(recentChecks));
  const flapping = allKeys.filter((k) => volatile.has(k));
  const alertable = allKeys.filter((k) => !volatile.has(k));
  const flapNote = flapping.length ? `flapping, not alerted: ${flapping.join(', ')}` : null;
  const base = { allKeys, alert: null, store: false, nextRunAt: null };

  const confirming = isConfirmRun(monitor, now);
  const pendingKeys = confirming ? monitor.pending.changes || [] : [];

  if (!allKeys.length) {
    if (monitor.pending) {
      return { ...base, outcome: 'suppressed', pending: null, note: 'the earlier change did not come back' };
    }
    return { ...base, outcome: 'unchanged', pending: null, note: null };
  }

  if (!alertable.length) {
    return { ...base, outcome: 'suppressed', pending: null, note: flapNote };
  }

  if (!confirming) {
    // First sighting (or a stale candidate): hold it back and look again soon.
    return {
      ...base,
      outcome: 'pending',
      pending: { at: new Date(now).toISOString(), changes: alertable, sightings: 1 },
      note: [`waiting to confirm: ${alertable.join(', ')}`, flapNote].filter(Boolean).join('; '),
      nextRunAt: nextRunForConfirm(now),
    };
  }

  const confirmed = alertable.filter((k) => pendingKeys.includes(k));
  if (!confirmed.length) {
    return { ...base, outcome: 'suppressed', pending: null, note: ['the change did not repeat', flapNote].filter(Boolean).join('; ') };
  }

  const sightings = (Number(monitor.pending.sightings) || 1) + 1;
  if (sightings < REQUIRED_SIGHTINGS) {
    // Seen again; look once more before alerting. Only the repeated keys carry on.
    return {
      ...base,
      outcome: 'pending',
      pending: { at: new Date(now).toISOString(), changes: confirmed, sightings },
      note: [`seen ${sightings} times, checking once more: ${confirmed.join(', ')}`, flapNote].filter(Boolean).join('; '),
      nextRunAt: nextRunForConfirm(now),
    };
  }

  const restricted = restrictDiff(diff, confirmed);
  const alert = shouldAlert(restricted, monitor.min_severity)
    ? { changes: restricted.changes, score: restricted.score, severity: topSeverity(restricted.changes) }
    : null;
  return {
    ...base,
    outcome: 'changed',
    pending: null,
    store: true,
    alert,
    note: [alert ? `confirmed: ${confirmed.join(', ')}` : `confirmed, below the alert threshold: ${confirmed.join(', ')}`, flapNote]
      .filter(Boolean).join('; '),
  };
}

// A snapshot records the engine calibration that measured it. When the
// stored one predates the current calibration, differences can come from the
// engine itself. Snapshots from before the field existed count as 1.
export function needsRebaseline(stored, candidate) {
  return (stored?.calibration ?? 1) !== (candidate?.calibration ?? 1);
}

// ---- robots.txt ---------------------------------------------------------

// Limits on untrusted robots.txt content. RFC 9309 asks parsers to read at
// least 500 KiB and allows ignoring the rest.
export const ROBOTS_MAX_BYTES = 500 * 1024;
export const ROBOTS_MAX_RULES = 512;
export const ROBOTS_MAX_PATTERN = 512;
export const ROBOTS_MAX_PATH = 2048;

// Whether robots.txt lets `agent` fetch `path`. Handles User-agent groups,
// Allow/Disallow with * and a trailing $, longest match wins, Allow wins
// ties. A missing or empty file allows everything. The text is untrusted:
// it is cut at 500 KiB, only the first 512 rules count, rules over 512
// characters are ignored, and matching is a literal glob walk, never a
// RegExp built from the file.
export function robotsAllows(text, path = '/', agent = 'designlang') {
  if (!text) return true;
  let src = String(text);
  if (src.length > ROBOTS_MAX_BYTES) src = src.slice(0, ROBOTS_MAX_BYTES);
  if (Buffer.byteLength(src) > ROBOTS_MAX_BYTES) src = Buffer.from(src).subarray(0, ROBOTS_MAX_BYTES).toString();
  path = String(path).slice(0, ROBOTS_MAX_PATH);
  const want = agent.toLowerCase();
  const groups = [];
  let cur = null;
  let lastWasAgent = false;
  let rules = 0;
  for (const raw of src.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim();
    if (!line) continue;
    const i = line.indexOf(':');
    if (i < 0) continue;
    const field = line.slice(0, i).trim().toLowerCase();
    const value = line.slice(i + 1).trim();
    if (field === 'user-agent') {
      if (!cur || !lastWasAgent) { cur = { agents: [], rules: [] }; groups.push(cur); }
      cur.agents.push(value.toLowerCase().slice(0, 100));
      lastWasAgent = true;
    } else if (field === 'allow' || field === 'disallow') {
      lastWasAgent = false;
      if (rules >= ROBOTS_MAX_RULES) break;
      rules++;
      if (cur && value.length <= ROBOTS_MAX_PATTERN) cur.rules.push({ allow: field === 'allow', pattern: value });
    } else {
      lastWasAgent = false;
    }
  }
  const named = groups.filter((g) => g.agents.some((a) => a !== '*' && want.includes(a)));
  const chosen = named.length ? named : groups.filter((g) => g.agents.includes('*'));
  let best = null;
  for (const g of chosen) {
    for (const r of g.rules) {
      if (!r.pattern) continue; // "Disallow:" with nothing allows everything
      if (!globMatches(r.pattern, path)) continue;
      const len = r.pattern.length;
      if (!best || len > best.len || (len === best.len && r.allow)) best = { len, allow: r.allow };
    }
  }
  return best ? best.allow : true;
}

// Prefix match of a robots pattern: '*' matches any run of characters and a
// trailing '$' anchors the end. Splits on '*' and finds each literal piece
// left to right with indexOf, so the work is bounded by pattern x path
// length (both capped) with no backtracking.
export function globMatches(pattern, path) {
  const anchored = pattern.endsWith('$');
  const body = anchored ? pattern.slice(0, -1) : pattern;
  const parts = body.split('*');
  const first = parts[0];
  if (!path.startsWith(first)) return false;
  let pos = first.length;
  if (parts.length === 1) return anchored ? path.length === first.length : true;
  const last = parts[parts.length - 1];
  for (let i = 1; i < parts.length - 1; i++) {
    if (!parts[i]) continue;
    const at = path.indexOf(parts[i], pos);
    if (at < 0) return false;
    pos = at + parts[i].length;
  }
  if (anchored) {
    // The last piece must end the path, after everything matched so far.
    return path.length - last.length >= pos && path.endsWith(last);
  }
  return last === '' || path.indexOf(last, pos) >= 0;
}

// ---- snapshot hash ------------------------------------------------------

// Hash of a snapshot without the fields that change on every capture.
export function snapshotHash(snapshot) {
  const { capturedAt, ...rest } = snapshot || {};
  return createHash('sha256').update(stableStringify(rest)).digest('hex');
}

export function stableStringify(v) {
  if (Array.isArray(v)) return '[' + v.map(stableStringify).join(',') + ']';
  if (v && typeof v === 'object') {
    return '{' + Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => JSON.stringify(k) + ':' + stableStringify(v[k])).join(',') + '}';
  }
  return JSON.stringify(v);
}
