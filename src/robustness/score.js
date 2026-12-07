// The robustness score: how each condition did, one number for the whole
// matrix, and the signal a monitor raises when a later run is worse.
//
// Pure. A condition's score starts at 100 and loses 14 per error (at most 70)
// and 5 per warning (at most 30). The overall score is the weighted mean of the
// conditions that ran; a condition that was skipped or could not load counts
// for nothing, so a run that ran out of time is not marked down for it.

export const CONDITIONS = Object.freeze([
  { id: 'rtl', label: 'Right to left', short: 'RTL', weight: 1, wcag: null, blurb: 'dir=rtl on the page. Layout must mirror without overflow or overlap.' },
  { id: 'zoom200', label: '200% text size', short: '200% text', weight: 1.5, wcag: '1.4.4', blurb: 'Every text size doubled. Nothing may be cut off or overlap.' },
  { id: 'reflow320', label: '320px reflow', short: '320px', weight: 1.5, wcag: '1.4.10', blurb: 'A 320px wide window. No sideways scrolling to read a line.', free: true },
  { id: 'forcedColors', label: 'Forced colours', short: 'High contrast', weight: 1, wcag: null, blurb: 'Windows high contrast. Controls must keep their edges and icons.' },
  { id: 'reducedMotion', label: 'Reduced motion', short: 'Reduced motion', weight: 1, wcag: '2.3.3', blurb: 'prefers-reduced-motion: reduce. Nothing should keep moving.' },
  { id: 'contrastMore', label: 'More contrast', short: 'More contrast', weight: 0.75, wcag: '1.4.3', blurb: 'prefers-contrast: more. Text must still meet contrast ratios.' },
  { id: 'dark', label: 'Dark mode', short: 'Dark', weight: 1, wcag: '1.4.3', blurb: 'prefers-color-scheme: dark. Text must stay readable.' },
  { id: 'longText', label: 'Long text (+40%)', short: 'Long text', weight: 1, wcag: null, blurb: 'Every string pseudo-localised 40% longer, as German or Finnish would be.' },
]);

export const CONDITION_IDS = Object.freeze(CONDITIONS.map((c) => c.id));
export const FREE_CONDITION_IDS = Object.freeze(CONDITIONS.filter((c) => c.free).map((c) => c.id));

const byId = Object.fromEntries(CONDITIONS.map((c) => [c.id, c]));
export function conditionInfo(id) { return byId[id] || null; }

export function countIssues(issues) {
  let errors = 0, warns = 0;
  for (const i of issues || []) { if (i.severity === 'error') errors++; else warns++; }
  return { errors, warns };
}

/** 0-100 for one condition's issues. */
export function conditionScore(issues) {
  const { errors, warns } = countIssues(issues);
  return Math.max(0, 100 - Math.min(70, errors * 14) - Math.min(30, warns * 5));
}

export function conditionStatus(issues) {
  const { errors, warns } = countIssues(issues);
  return errors ? 'fail' : warns ? 'warn' : 'pass';
}

export function gradeFor(score) {
  return score >= 90 ? 'A' : score >= 80 ? 'B' : score >= 70 ? 'C' : score >= 60 ? 'D' : 'F';
}

/**
 * @param results  [{ id, status: 'pass'|'warn'|'fail'|'skipped'|'error', score }]
 * Returns { score, grade, ran, skipped, grid }, grid being one row per
 * condition in matrix order for the page to draw.
 */
export function scoreMatrix(results) {
  const ran = (results || []).filter((r) => r.status === 'pass' || r.status === 'warn' || r.status === 'fail');
  let total = 0, weights = 0;
  for (const r of ran) {
    const w = byId[r.id]?.weight ?? 1;
    total += r.score * w; weights += w;
  }
  const score = weights ? Math.round(total / weights) : null;
  return {
    score,
    grade: score == null ? null : gradeFor(score),
    ran: ran.length,
    skipped: (results || []).length - ran.length,
    grid: (results || []).map((r) => ({
      id: r.id, label: byId[r.id]?.label || r.id, status: r.status, score: r.score ?? null,
      errors: r.counts?.errors ?? 0, warns: r.counts?.warns ?? 0, shot: r.shot || null,
    })),
  };
}

// ---- monitor signal --------------------------------------------------------

export const SIGNAL = Object.freeze({ majorDrop: 10, minorDrop: 4 });

const RANK = { pass: 0, warn: 1, fail: 2 };

/**
 * Compare a run with the one before it. `prev` and `next` are stored run
 * summaries ({ score, conditions: [{ id, status, score }] }).
 * Returns { level: 'none' | 'minor' | 'major', scoreDelta, regressed: [ids],
 * fixed: [ids], summary }. Major: the score fell by 10 or more, or reflow or
 * text zoom (the two AA conditions with a hard threshold) went to fail.
 * Minor: it fell by 4 or more, or any condition got worse.
 */
export function robustnessSignal(prev, next) {
  if (!next || next.score == null) return { level: 'none', scoreDelta: 0, regressed: [], fixed: [], summary: 'No score to compare.' };
  if (!prev || prev.score == null) return { level: 'none', scoreDelta: 0, regressed: [], fixed: [], first: true, summary: `First run: ${next.score}/100.` };
  const prevBy = Object.fromEntries((prev.conditions || []).map((c) => [c.id, c]));
  const regressed = [], fixed = [];
  let hardFail = false;
  for (const c of next.conditions || []) {
    const p = prevBy[c.id];
    if (!p || !(c.status in RANK) || !(p.status in RANK)) continue;
    if (RANK[c.status] > RANK[p.status]) {
      regressed.push(c.id);
      if (c.status === 'fail' && (c.id === 'reflow320' || c.id === 'zoom200')) hardFail = true;
    } else if (RANK[c.status] < RANK[p.status]) fixed.push(c.id);
  }
  const scoreDelta = next.score - prev.score;
  let level = 'none';
  if (scoreDelta <= -SIGNAL.majorDrop || hardFail) level = 'major';
  else if (scoreDelta <= -SIGNAL.minorDrop || regressed.length) level = 'minor';
  const name = (id) => byId[id]?.short || id;
  const parts = [];
  if (scoreDelta !== 0) parts.push(`score ${scoreDelta > 0 ? 'up' : 'down'} ${Math.abs(scoreDelta)} to ${next.score}`);
  if (regressed.length) parts.push(`worse: ${regressed.map(name).join(', ')}`);
  if (fixed.length) parts.push(`better: ${fixed.map(name).join(', ')}`);
  return { level, scoreDelta, regressed, fixed, summary: parts.length ? parts.join('; ') : 'No change.' };
}
