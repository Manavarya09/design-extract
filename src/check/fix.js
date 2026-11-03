// Apply Brand Check autofixes and render them as a unified diff.

const RANK = { exact: 0, near: 1, far: 2 };

// Fixes whose confidence is within `upTo` ('exact' | 'near' | 'far'). Overlaps
// are resolved by keeping the earliest, so two rules never fight over a range.
export function selectFixes(violations, { upTo = 'near' } = {}) {
  const limit = RANK[upTo] ?? 1;
  const picked = [];
  let cursor = -1;
  const withFix = violations
    .filter((v) => v.fix && (RANK[v.confidence] ?? 2) <= limit)
    .sort((a, b) => a.fix.start - b.fix.start || a.fix.end - b.fix.end);
  for (const v of withFix) {
    if (v.fix.start < cursor) continue;
    picked.push(v);
    cursor = v.fix.end;
  }
  return picked;
}

export function applyFixes(text, violations, opts) {
  const picked = selectFixes(violations, opts);
  // picked is sorted and non-overlapping: one forward pass, linear in size.
  const parts = [];
  let at = 0;
  for (const v of picked) {
    parts.push(text.slice(at, v.fix.start), v.fix.text);
    at = v.fix.end;
  }
  parts.push(text.slice(at));
  return { text: parts.join(''), applied: picked.length };
}

// Line-based unified diff. Fixes never add or remove lines, but this handles
// the general case with a simple common-prefix/suffix hunk per changed region.
export function unifiedDiff(path, before, after, context = 3) {
  if (before === after) return '';
  const a = before.split('\n');
  const b = after.split('\n');
  const changed = [];
  const max = Math.max(a.length, b.length);
  for (let i = 0; i < max; i++) if (a[i] !== b[i]) changed.push(i);

  // Group changed lines into hunks with context.
  const hunks = [];
  for (const i of changed) {
    const last = hunks[hunks.length - 1];
    if (last && i - last.end <= context * 2) last.end = i;
    else hunks.push({ start: i, end: i });
  }
  const out = [`--- a/${path}`, `+++ b/${path}`];
  for (const h of hunks) {
    const from = Math.max(0, h.start - context);
    const to = Math.min(max - 1, h.end + context);
    const lines = [];
    let aCount = 0;
    let bCount = 0;
    for (let i = from; i <= to; i++) {
      if (a[i] === b[i]) { lines.push(` ${a[i] ?? ''}`); aCount++; bCount++; continue; }
      if (i < a.length) { lines.push(`-${a[i]}`); aCount++; }
      if (i < b.length) { lines.push(`+${b[i]}`); bCount++; }
    }
    out.push(`@@ -${from + 1},${aCount} +${from + 1},${bCount} @@`, ...lines);
  }
  return out.join('\n') + '\n';
}
