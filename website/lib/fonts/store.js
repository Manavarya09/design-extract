// Saved Font intelligence reports (Pro), in public.font_reports.

export const KEEP_PER_PROJECT = 10;

// A report's headline numbers for the saved-reports list.
export function summaryOf(report) {
  return { ...report.summary, host: report.host, generatedAt: report.generatedAt };
}

export async function saveReport(db, { user, project = null, report }) {
  const { data, error } = await db.rpc('save_font_report', {
    p_user: user.id,
    p_project: project?.id ?? null,
    p_workspace: project?.workspace_id ?? null,
    p_url: String(report.url).slice(0, 2048),
    p_host: String(report.host).slice(0, 255),
    p_summary: summaryOf(report),
    p_report: report,
    p_keep: KEEP_PER_PROJECT,
  });
  if (error) {
    console.error('[fonts] save_font_report failed', error.message);
    return { ok: false };
  }
  return { ok: true, id: data };
}

export async function listReports(db, { projectId = null, userId = null, limit = 10 }) {
  let q = db.from('font_report_list').select('*').order('created_at', { ascending: false }).limit(limit);
  q = projectId ? q.eq('project_id', projectId) : q.eq('user_id', userId).is('project_id', null);
  const { data } = await q;
  return data || [];
}

export async function getReport(db, id) {
  const { data } = await db.from('font_reports').select('id, user_id, project_id, workspace_id, report, created_at').eq('id', id).maybeSingle();
  return data || null;
}
