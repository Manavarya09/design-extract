// Shaping for the dashboard and the history page. Pure functions.

// credit_status row -> what the meter shows.
export function creditsView(row) {
  if (!row) return null;
  const limit = Math.max(Number(row.credits_limit) || 0, 0);
  const used = Math.max(Number(row.credits_used) || 0, 0);
  const left = Math.max(limit - used, 0);
  return {
    plan: row.plan || 'free',
    monthly: !!row.monthly,
    used,
    limit,
    left,
    pct: limit ? Math.min(100, Math.round((used / limit) * 100)) : 0,
    resetsAt: row.resets_at || null,
  };
}

export function creditsLine(c) {
  if (!c) return '';
  if (c.monthly) return `${c.left} of ${c.limit} credits left this month`;
  return `${c.left} of ${c.limit} free ${c.limit === 1 ? 'run' : 'runs'} left`;
}

// Active monitors and the latest alerts, from monitors and alerts rows.
export function monitorSummary(monitors = [], alerts = [], limit = 5) {
  const count = (status) => monitors.filter((m) => m.status === status).length;
  return {
    total: monitors.length,
    active: count('active'),
    failing: count('failing'),
    paused: count('paused'),
    quota: count('quota'),
    // Projects that have a monitor that is not paused, so Home can say which sites are watched.
    watched: [...new Set(monitors.filter((m) => m.project_id && m.status !== 'paused').map((m) => m.project_id))],
    alerts: [...alerts]
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, limit)
      .map((a) => ({
        id: a.id, severity: a.severity, created_at: a.created_at, monitor_id: a.monitor_id,
        url: a.url || null, project_id: a.project_id || null, project_name: a.project_name || null,
        to_snapshot: a.to_snapshot || null, from_snapshot: a.from_snapshot || null,
        headline: alertHeadline(a.summary),
      })),
  };
}

// One line from an alert's summary ({ changes: [...] } or a list).
export function alertHeadline(summary) {
  const list = Array.isArray(summary) ? summary : summary?.changes || summary?.top || [];
  const first = list[0];
  if (!first) return 'The design changed.';
  const text = typeof first === 'string' ? first : first.text || first.label || first.key || '';
  const more = list.length - 1;
  return `${text || 'The design changed'}${more > 0 ? ` and ${more} more` : ''}`;
}

export function timeAgo(iso, now = new Date()) {
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return '';
  const s = Math.max(0, Math.round((now.getTime() - t) / 1000));
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d} ${d === 1 ? 'day' : 'days'} ago`;
  return new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export const TOOL_LABEL = { extract: 'Read a site', motion: 'Motion read', studio: 'Studio' };
export const SOURCE_LABEL = { web: 'Website', monitor: 'Monitor', api: 'API' };

// Where "re-run" goes for a history row. A run that produced a snapshot in a
// project is re-read through that project (one credit); other runs go back to
// the home page reader with the URL filled in.
export function rerunTarget(run) {
  if (run?.project_id) return { type: 'project', projectId: run.project_id, url: run.url };
  return { type: 'reader', href: `/?url=${encodeURIComponent(run?.url || '')}` };
}

// Where "re-open" goes, or null when the run saved nothing.
export function reopenHref(run) {
  if (!run?.project_id) return null;
  return `/projects/view?id=${encodeURIComponent(run.project_id)}`;
}

export function hostOfUrl(url) {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return String(url || ''); }
}
