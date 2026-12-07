// Server helpers for the Design Debt routes: pricing, the Pro gate, storing a
// report, and the shapes the pages read.

import { analyzeSheets } from '../../../src/debt/analyze.js';
import { collectUrl } from '../../../src/debt/source.js';
import { createGuardedFetchText, createUrlGuard } from './guarded-fetch.js';
import { isUuid } from '../vault/files.js';

export const CREDITS = { scan: 1, pr: 3 };
export const PRS_PER_HOUR = 5;

const fail = (status, code, error) => Response.json({ error, code }, { status });
export { fail };

/** Pro or higher. Mirrors plan_features(): anything but 'free' counts. */
export async function proFeatures(db, user, workspaceId = null) {
  const { data } = await db.rpc('plan_features', { p_user: user.id, p_workspace: workspaceId });
  const plan = data?.plan || 'free';
  return { plan, pro: plan !== 'free' };
}

export const proOnly = () => fail(402, 'pro_only', 'Design Debt history, report pages and the cleanup PR bot are part of Pro. The score itself is free in the CLI: npx designlang debt <url>.');

/** Read a URL (guarded) and score it. Throws plain Errors with user-safe messages. */
export async function scanUrl(url, { fetchText = createGuardedFetchText(), guard = createUrlGuard() } = {}) {
  const { url: finalUrl, sheets, skipped } = await collectUrl(url, { fetchText, guard });
  const report = analyzeSheets(sheets, { scope: 'page' });
  return { target: finalUrl, report, skipped };
}

/** The small part of a report the lists and trend chart read. */
export function summaryOf(report) {
  return {
    headline: report.headline || null,
    parts: report.parts,
    projected: report.projected,
    categories: Object.fromEntries(Object.entries(report.categories).map(([k, c]) => [k, { coverage: c.coverage, hardcoded: c.hardcoded, tokenised: c.tokenised }])),
    specificity: report.specificity,
    unused: report.variables.unusedCount,
    totals: report.totals,
  };
}

/** The report as stored: no internal stats, bounded lists. */
export function storedReport(report, extra = {}) {
  const { stats, ...rest } = report;
  return { ...rest, ...extra };
}

export const hostKey = (kind, target) => {
  if (kind === 'repo') return String(target).toLowerCase().slice(0, 140);
  try { return new URL(target).hostname.replace(/^www\./, '').slice(0, 255); } catch { return String(target).slice(0, 255); }
};

export async function saveReport(db, { user, projectId = null, kind, target, report, runId = null, extra = {} }) {
  const { data, error } = await db.rpc('save_debt_report', {
    p_user: user.id, p_project: projectId, p_kind: kind, p_target: String(target).slice(0, 2048), p_host: hostKey(kind, target),
    p_score: report.score, p_grade: report.grade, p_summary: summaryOf(report), p_report: storedReport(report, extra), p_run: runId,
  });
  if (error) throw new Error(`save_debt_report: ${error.message}`);
  return data;
}

export async function ownedReport(db, user, id) {
  if (!isUuid(id)) return null;
  const { data } = await db.from('debt_reports').select('id, project_id, kind, target, host, score, grade, summary, report, created_at')
    .eq('id', id).eq('user_id', user.id).maybeSingle();
  return data || null;
}

export const LIST_COLUMNS = 'id, project_id, kind, target, host, score, grade, summary, created_at';
