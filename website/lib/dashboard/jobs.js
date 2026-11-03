// The three jobs at the top of the dashboard: the latest re-theme pull
// request, the brand score, and this week's competitor brief. Pure, so the
// API route and the cards agree (dashboard.test.js).
//
// Inputs are rows as the API reads them. Every input may be missing: the job
// tables (retheme_jobs, guard_checks, intel_briefs) belong to those jobs and
// may not exist yet, so the route passes null and the card shows its setup
// invitation. Two existing sources fill in until then: the newest Design Debt
// report stands in for the brand score, and Competitor Watch groups count as
// watching.

const num = (v) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Number(v) : null);
const clampScore = (v) => { const n = num(v); return n === null ? null : Math.max(0, Math.min(100, Math.round(n))); };

export function rethemeStatus(row) {
  if (!row) return { state: 'empty', latest: null };
  return {
    state: 'ready',
    latest: {
      title: row.title || (row.source_host ? `Re-theme to ${row.source_host}` : 'Re-theme pull request'),
      repo: row.repo || null,
      number: num(row.pr_number),
      url: row.pr_url || null,
      status: ['open', 'merged', 'closed', 'draft', 'running', 'failed'].includes(row.status) ? row.status : 'open',
      score: clampScore(row.brand_score),
      createdAt: row.created_at || null,
    },
  };
}

export function guardStatus(check, debt) {
  if (check) {
    return {
      state: 'ready',
      source: 'guard',
      score: clampScore(check.score),
      target: check.repo || check.host || null,
      flagged: num(check.flagged) ?? 0,
      checkedAt: check.created_at || null,
    };
  }
  if (debt && clampScore(debt.score) !== null) {
    return { state: 'ready', source: 'debt', score: clampScore(debt.score), target: debt.host || null, flagged: null, checkedAt: debt.created_at || null };
  }
  return { state: 'empty', source: null, score: null, target: null, flagged: null, checkedAt: null };
}

// A brief counts as "this week's" when it is under 8 days old.
export function intelStatus(brief, groups = [], now = new Date()) {
  const watching = Array.isArray(groups) ? groups.length : 0;
  if (brief) {
    const age = now - new Date(brief.created_at);
    return {
      state: 'ready',
      watching,
      brief: {
        title: brief.title || 'Your weekly design brief',
        url: brief.url || null,
        changes: num(brief.change_count) ?? 0,
        createdAt: brief.created_at || null,
        current: Number.isFinite(age) && age < 8 * 86400000,
      },
    };
  }
  if (watching) {
    const last = groups.map((g) => g.last_digest_at).filter(Boolean).sort().pop() || null;
    return { state: 'watching', watching, brief: null, lastDigestAt: last };
  }
  return { state: 'empty', watching: 0, brief: null };
}

export function jobsSummary({ retheme = null, guardCheck = null, debt = null, brief = null, groups = [] } = {}, now = new Date()) {
  return {
    retheme: rethemeStatus(retheme),
    guard: guardStatus(guardCheck, debt),
    intel: intelStatus(brief, groups, now),
  };
}
