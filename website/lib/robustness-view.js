// What the Robustness tab shows, worked out from a stored run. Pure, so the
// wording and the grouping are tested. Imports only the engine's pure score
// module (condition names), never the browser parts.

import { CONDITIONS, conditionInfo } from '../../src/robustness/score.js';
import { conditionHeadline, issueSentence, wcagSentences } from '../../src/robustness/summary.js';

export { issueSentence, wcagSentences };

export const STATUS_LABEL = Object.freeze({
  pass: 'Pass', warn: 'Warnings', fail: 'Fail', skipped: 'Skipped', error: 'Not measured',
});

export const ISSUE_LABEL = Object.freeze({
  'overflow-x': 'Sideways overflow',
  'offscreen-start': 'Unreachable content',
  clipped: 'Clipped text',
  truncated: 'Truncated text',
  overlap: 'Overlapping text',
  'icon-hidden': 'Icon can vanish',
  'boundary-lost': 'Control loses its edge',
  'motion-running': 'Still moving',
  'media-autoplay': 'Media keeps playing',
  'smooth-scroll': 'Smooth scrolling',
  'pixels-changing': 'Screen still changing',
  'pulse-running': 'Keeps pulsing',
  contrast: 'Low contrast',
  'target-size': 'Target too small',
  'focus-none': 'No focus indicator',
  'focus-weak': 'Weak focus indicator',
  'focus-obscured': 'Focus hidden',
});

export const CVD_NAMES = Object.freeze({
  protanopia: 'Protanopia', deuteranopia: 'Deuteranopia', tritanopia: 'Tritanopia', achromatopsia: 'Achromatopsia',
});

export function issueLabel(type) { return ISSUE_LABEL[type] || type; }

/** Issues grouped by type, errors first: [{ type, label, severity, items }]. */
export function issueGroups(issues) {
  const groups = new Map();
  for (const i of issues || []) {
    let g = groups.get(i.type);
    if (!g) { g = { type: i.type, label: issueLabel(i.type), severity: i.severity, items: [] }; groups.set(i.type, g); }
    if (i.severity === 'error') g.severity = 'error';
    g.items.push(i);
  }
  return [...groups.values()].sort((a, b) => (a.severity === b.severity ? b.items.length - a.items.length : a.severity === 'error' ? -1 : 1));
}

/** Background tone for the score card. */
export function scoreTone(score) {
  if (score == null) return 'grey';
  return score >= 90 ? 'lime' : score >= 70 ? 'purple' : 'grey';
}

/** "2 errors, 1 warning", or "No problems". */
export function countsText({ errors = 0, warns = 0 } = {}) {
  const parts = [];
  if (errors) parts.push(`${errors} ${errors === 1 ? 'error' : 'errors'}`);
  if (warns) parts.push(`${warns} ${warns === 1 ? 'warning' : 'warnings'}`);
  return parts.join(', ') || 'No problems';
}

/**
 * The cards of the condition grid, baseline first, then every condition in
 * matrix order (a condition the run did not include shows as skipped).
 */
export function gridItems(result, available = {}) {
  if (!result) return [];
  const have = (f) => !!f && available[f] !== false;
  const items = [{
    id: 'baseline', label: 'Baseline', blurb: 'The page as it normally renders, at 1280px.', status: null, score: null,
    counts: { errors: 0, warns: 0 }, shot: have(result.baseline?.shot) ? result.baseline.shot : null, issues: result.baseline?.issues || [],
  }];
  const byId = Object.fromEntries((result.conditions || []).map((c) => [c.id, c]));
  for (const info of CONDITIONS) {
    const c = byId[info.id];
    if (!c && result.tier === 'free' && !info.free) continue;
    items.push({
      id: info.id, label: info.label, blurb: info.blurb, wcag: info.wcag,
      status: c?.status || 'skipped', score: c?.score ?? null, counts: c?.counts || { errors: 0, warns: 0 },
      shot: have(c?.shot) ? c.shot : null, issues: c?.issues || [], note: c?.note || (c ? null : 'Not part of this run.'),
      info: c?.info || null,
      headline: c ? conditionHeadline(c) : null,
    });
  }
  return items;
}

/** The four colour-vision previews: [{ type, label, file }]. */
export function cvdItems(result, available = {}) {
  const files = result?.cvd?.files || {};
  return Object.keys(CVD_NAMES).filter((t) => files[t]).map((t) => ({ type: t, label: CVD_NAMES[t], file: files[t], available: available[files[t]] !== false }));
}

/** One line and a tone for the monitor signal; null when there is nothing to say. */
export function signalNote(signal) {
  if (!signal || signal.level === 'none' || signal.first) return null;
  return {
    tone: signal.level === 'major' ? 'major' : 'minor',
    title: signal.level === 'major' ? 'This site got much less robust' : 'This site got a little less robust',
    text: signal.summary,
  };
}

/** The three WCAG 2.2 rows for a result. */
export function wcagRows(result) {
  const w = result?.wcag22;
  if (!w) return [];
  return [
    { id: 'target', rule: '2.5.8', label: 'Target size', pass: !!w.targetSize?.pass,
      text: w.targetSize?.pass ? `${w.targetSize.checked} targets checked` : `${w.targetSize.failed} of ${w.targetSize.checked} are under 24px with no room around them` },
    { id: 'focus', rule: '2.4.7 / 2.4.11', label: 'Focus', pass: !!w.focus?.pass,
      text: `${w.focus?.stops ?? 0} stops walked: ${w.focus?.none ?? 0} without an indicator, ${w.focus?.obscured ?? 0} hidden${w.focus?.weak ? `, ${w.focus.weak} thin or pale (2.4.13, AAA)` : ''}` },
    { id: 'contrast', rule: '1.4.3', label: 'Contrast', pass: !!w.contrast?.pass,
      text: w.contrast?.pass ? `${w.contrast.pairs} colour pairs checked` : `${w.contrast.failures.length} colour pairs fail` },
  ];
}

export function fileUrl(projectId, runId, file) {
  return `/api/vault/projects/${encodeURIComponent(projectId)}/robustness?run=${encodeURIComponent(runId)}&f=${encodeURIComponent(file)}`;
}

export function conditionName(id) { return conditionInfo(id)?.short || id; }

/**
 * Where to look on a screenshot for one issue: the issue's box with some room
 * around it, kept inside the picture. `shot` is { width, height } of the
 * stored picture (pages are captured at 1:1, at most 2400px tall). Returns
 * null when the issue has no box or it falls outside the picture.
 */
export function issueCrop(box, shot, { pad = 24, minW = 220, minH = 90, maxH = 360 } = {}) {
  if (!box || !shot || !(shot.width > 0) || !(shot.height > 0)) return null;
  if (box.y >= shot.height || box.x >= shot.width || box.x + box.w <= 0 || box.y + box.h <= 0) return null;
  let w = Math.max(minW, Math.min(shot.width, box.w + pad * 2));
  let h = Math.max(minH, Math.min(maxH, box.h + pad * 2));
  w = Math.min(w, shot.width);
  h = Math.min(h, shot.height);
  const cx = box.x + box.w / 2, cy = box.y + Math.min(box.h, maxH - pad * 2) / 2;
  const x = Math.round(Math.max(0, Math.min(shot.width - w, cx - w / 2)));
  const y = Math.round(Math.max(0, Math.min(shot.height - h, cy - h / 2)));
  return {
    x, y, w: Math.round(w), h: Math.round(h),
    // The box inside the crop, for an outline.
    mark: { x: Math.round(box.x - x), y: Math.round(box.y - y), w: Math.round(Math.min(box.w, w)), h: Math.round(Math.min(box.h, h)) },
  };
}

/** How many issues to show before "Show all", per group. */
export const ISSUES_SHOWN = 4;
