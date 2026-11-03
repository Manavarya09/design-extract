// Pure helpers for the Design Debt pages: the dial, the trend line, labels.

export const PART_LABELS = {
  coverage: 'Token coverage',
  duplication: 'Duplication',
  specificity: 'Specificity',
  variables: 'Variables',
};
export const PART_HELP = {
  coverage: 'Share of colour, spacing, radius and type values that use a token.',
  duplication: 'Hardcoded values a cleaner scale would merge away.',
  specificity: 'Penalty for !important and heavy selectors.',
  variables: 'CSS variables that something actually reads.',
};
export const CATEGORY_LABELS = { color: 'Colour', spacing: 'Spacing', radius: 'Radius', type: 'Type' };

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

/** Dial geometry for a 270-degree gauge. Returns the dash values for the filled arc. */
export function dial(score, radius = 80) {
  const circumference = 2 * Math.PI * radius;
  const arc = circumference * 0.75;
  const s = score == null ? 0 : clamp(score, 0, 100);
  const filled = (arc * s) / 100;
  return { circumference, track: `${arc} ${circumference}`, fill: `${filled} ${circumference}`, rotate: 135 };
}

export function gradeTone(grade) {
  if (grade === 'A' || grade === 'B') return 'good';
  if (grade === 'C' || grade === 'D') return 'mid';
  if (grade === 'F') return 'bad';
  return 'none';
}

export function describeScore(score, grade) {
  if (score == null) return 'Nothing to score';
  return `${score} out of 100, grade ${grade}`;
}

/** Oldest first, only reports with a score. */
export function seriesOf(reports) {
  return [...(reports || [])]
    .filter((r) => r && r.score != null)
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
}

/**
 * Trend line geometry. Points are spread evenly (a run is an event, not a
 * moment), the y axis is fixed 0-100 so charts of different sites compare.
 */
export function trend(reports, width = 560, height = 180, pad = 16) {
  const series = seriesOf(reports);
  const n = series.length;
  const x = (i) => (n === 1 ? width / 2 : pad + (i * (width - 2 * pad)) / (n - 1));
  const y = (s) => pad + ((100 - clamp(s, 0, 100)) * (height - 2 * pad)) / 100;
  const points = series.map((r, i) => ({ x: Math.round(x(i) * 10) / 10, y: Math.round(y(r.score) * 10) / 10, score: r.score, grade: r.grade, at: r.created_at, id: r.id }));
  return {
    points,
    path: points.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' '),
    delta: n >= 2 ? series[n - 1].score - series[0].score : null,
    last: n ? series[n - 1].score : null,
  };
}

export function deltaText(delta) {
  if (delta == null) return 'Run it again later to see a trend.';
  if (delta === 0) return 'No change since the first run.';
  return `${delta > 0 ? 'Up' : 'Down'} ${Math.abs(delta)} point${Math.abs(delta) === 1 ? '' : 's'} since the first run.`;
}

/** Group a history list by host, newest scan first, for the /debt index. */
export function byHost(reports) {
  const map = new Map();
  for (const r of reports || []) {
    const e = map.get(r.host) || { host: r.host, kind: r.kind, reports: [] };
    e.reports.push(r);
    map.set(r.host, e);
  }
  return [...map.values()].map((e) => ({ ...e, latest: e.reports[0] })).sort((a, b) => new Date(b.latest.created_at) - new Date(a.latest.created_at));
}

/** Share of the bar to fill for a coverage figure, never below a sliver when non-zero. */
export function barPct(v) {
  if (v == null) return 0;
  return v > 0 ? clamp(v, 2, 100) : 0;
}

/** True for a plain owner/name or github.com URL. */
export function looksLikeRepo(v) {
  return /^(https?:\/\/(www\.)?github\.com\/)?[A-Za-z0-9][A-Za-z0-9-]{0,38}\/[A-Za-z0-9_.-]{1,100}(\.git)?\/?$/.test(String(v || '').trim());
}

export function levelText(level) {
  return level === 'near'
    ? 'Exact matches plus near matches (colours within 3 dE, scales within 3%).'
    : 'Exact matches only: a value that already equals a token.';
}

/** Display text for a PR-bot error code. */
export function prErrorText(code, fallback) {
  const map = {
    no_write: 'The token cannot write to this repo. Give it Contents and Pull requests (read and write) on this repository only.',
    bad_token: 'Use a fine-grained token that starts with github_pat_.',
    token_rejected: 'GitHub rejected the token. It may have expired or been revoked.',
    not_configured: 'Repo connections are not turned on for this server yet.',
  };
  return map[code] || fallback || 'Something went wrong.';
}
