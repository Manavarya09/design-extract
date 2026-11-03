// Pure helpers for the Deep Crawl page (no React, no network).

export const PHASES = [
  { id: 'queued', label: 'Queued' },
  { id: 'discovering', label: 'Finding pages' },
  { id: 'probing', label: 'Grouping templates' },
  { id: 'crawling', label: 'Reading pages' },
  { id: 'finishing', label: 'Merging' },
];

/** Index into PHASES for a job, so the page can mark past and current steps. */
export function phaseIndex(job) {
  if (!job) return -1;
  if (job.status === 'queued') return 0;
  if (job.status === 'done') return PHASES.length;
  const i = PHASES.findIndex((p) => p.id === job.progress?.phase);
  return i < 0 ? 1 : i;
}

/** 0..100 for the progress bar. */
export function progressPct(job) {
  if (!job) return 0;
  if (job.status === 'done') return 100;
  const p = job.progress || {};
  const total = p.sampled || 0;
  switch (p.phase) {
    case 'discovering': return 4;
    case 'probing': return p.discovered ? 6 + Math.min(1, (p.probed || 0) / p.discovered) * 14 : 6;
    case 'crawling': return total ? 20 + Math.min(1, ((p.done || 0) + (p.failed || 0)) / total) * 72 : 20;
    case 'finishing': return 96;
    default: return job.status === 'queued' ? 0 : 2;
  }
}

/** "1st", "2nd", "13th". */
export function ordinal(n) {
  const v = n % 100;
  const th = v >= 11 && v <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th');
  return `${n}${th}`;
}

/** Where a queued job stands, in words. */
export function queueText(position) {
  if (!position) return 'Waiting for a worker.';
  if (position === 1) return 'You are next in line.';
  return `You are ${ordinal(position)} in line.`;
}

export function stopText(stopped) {
  return ({
    time: 'The time limit was reached, so this covers the pages read by then.',
    bytes: 'The data limit was reached, so this covers the pages read by then.',
    requests: 'The request limit was reached, so this covers the pages read by then.',
  })[stopped] || null;
}

/** Heatmap shade 0..4 from the share (0..1) of a page's uses that are off-system. */
export function heatLevel(share) {
  if (!(share > 0)) return 0;
  if (share < 0.05) return 1;
  if (share < 0.15) return 2;
  if (share < 0.35) return 3;
  return 4;
}

export function pagePath(url) {
  try { const u = new URL(url); return (u.pathname + u.search) || '/'; } catch { return String(url || ''); }
}

const clampPx = (n, max) => Math.max(0, Math.min(max, Number(n) || 0));

/** Inline style that draws a cluster's style as a small specimen. */
export function specimenStyle(s) {
  if (!s) return {};
  const [t, r, b, l] = s.pad || [0, 0, 0, 0];
  return {
    background: s.bg || 'transparent',
    color: s.color || 'inherit',
    borderRadius: s.radius >= 100 ? 999 : clampPx(s.radius, 40),
    padding: `${clampPx(t, 28)}px ${clampPx(r, 40)}px ${clampPx(b, 28)}px ${clampPx(l, 40)}px`,
    fontSize: Math.max(11, Math.min(20, s.fontSize || 14)),
    fontWeight: s.fontWeight || 400,
    border: s.border ? `${clampPx(s.border.w, 4)}px solid ${s.border.color || '#cccccc'}` : '1px solid transparent',
    boxShadow: s.shadow ? '0 4px 12px rgba(28, 31, 59, 0.18)' : 'none',
  };
}

export function specLine(s) {
  if (!s) return '';
  const bits = [];
  if (s.bg) bits.push(s.bg);
  if (s.color) bits.push(`text ${s.color}`);
  bits.push(`${s.radius}px radius`, `${s.fontSize}px / ${s.fontWeight}`, `pad ${(s.pad || []).join(' ')}`);
  return bits.join(' · ');
}
