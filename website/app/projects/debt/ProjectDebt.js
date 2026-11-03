'use client';

import { useCallback, useEffect, useState } from 'react';
import { ErrorNote, Gate, vaultFetch, useVaultData } from '../vault-ui';
import { formatWhen, hostOf } from '../../../lib/vault/view.js';
import { GradeChip, ReportBody, TrendChart } from '../../debt/parts';

// The Design Debt tab of a project: score the project's site, see the trend.
export default function ProjectDebt() {
  const [id, setId] = useState(undefined);
  useEffect(() => { setId(new URLSearchParams(window.location.search).get('id') || ''); }, []);

  const { gate, status, data, error, code } = useVaultData(id ? `/api/vault/projects/${encodeURIComponent(id)}` : null);
  const project = data?.project;
  const [reports, setReports] = useState([]);
  const [current, setCurrent] = useState(null);   // { target, report, when }
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState(null);

  const loadHistory = useCallback(async () => {
    if (!id) return;
    const res = await vaultFetch(`/api/debt/reports?project=${encodeURIComponent(id)}&limit=60`);
    if (res.ok) setReports(res.body.reports);
  }, [id]);
  useEffect(() => { if (!gate && id) loadHistory(); }, [gate, id, loadHistory]);

  async function open(rid) {
    const res = await vaultFetch(`/api/debt/reports/${encodeURIComponent(rid)}`);
    if (res.ok) setCurrent({ target: res.body.report.target, report: res.body.report.report, when: res.body.report.created_at });
  }
  // Show the newest saved report when the tab opens.
  useEffect(() => { if (reports[0] && !current) open(reports[0].id); }, [reports]); // eslint-disable-line react-hooks/exhaustive-deps

  async function scan() {
    setBusy(true);
    setActionError(null);
    const res = await vaultFetch('/api/debt/scan', { method: 'POST', body: JSON.stringify({ project_id: id }) });
    setBusy(false);
    if (!res.ok) { setActionError({ error: res.body?.error, code: res.body?.code }); return; }
    setCurrent({ target: res.body.target, report: res.body.report, when: new Date().toISOString() });
    loadHistory();
  }

  return (
    <>
      <a href={id ? `/projects/view?id=${encodeURIComponent(id)}` : '/projects'} className="vt-crumb">&larr; {project ? project.name : 'Project'}</a>
      <Gate gate={gate} what="Design Debt" />
      {!gate && status === 'error' && <ErrorNote error={error} code={code} />}
      {!gate && project && (
        <div className="db-stack">
          <div className="vt-head" style={{ marginBottom: 0 }}>
            <div>
              <h1 className="vt-title">Design <strong>Debt</strong></h1>
              <p className="vt-sub">{hostOf(project.root_url)} &middot; {reports.length} saved score{reports.length === 1 ? '' : 's'}</p>
            </div>
            <button type="button" className="vt-btn vt-btn-navy" onClick={scan} disabled={busy}>{busy ? 'Reading the site…' : 'Score now (1 credit)'}</button>
          </div>

          {actionError && (
            <div>
              <ErrorNote error={actionError.error} code={actionError.code} />
              {actionError.code === 'pro_only' && <p className="vt-note"><a href="/pricing" className="vt-link">See Pro</a></p>}
            </div>
          )}

          {!current && reports.length === 0 && (
            <div className="vt-empty vt-tone-lime">
              <h2>No score yet</h2>
              <p>Score this project&apos;s site to see its token coverage, duplicates and a ranked cleanup plan. Each run is kept, so you can watch the trend.</p>
            </div>
          )}

          {current && <div aria-live="polite"><ReportBody report={current.report} target={current.target} when={current.when} /></div>}

          {reports.length > 0 && (
            <>
              <TrendChart reports={reports} title="Trend over time" onPick={open} />
              <section className="vt-card" aria-labelledby="pd-runs-h">
                <div className="vt-card-head"><h2 id="pd-runs-h">Earlier scores</h2></div>
                <ul className="db-runs">
                  {reports.slice(0, 15).map((r) => (
                    <li key={r.id}>
                      <span><GradeChip grade={r.grade} /> <strong>{r.score ?? '–'}</strong> <span className="vt-meta">{formatWhen(r.created_at)}</span>{r.summary?.headline ? <span className="vt-meta db-run-line">{r.summary.headline}</span> : null}</span>
                      <button type="button" className="vt-link" onClick={() => open(r.id)}>Show</button>
                    </li>
                  ))}
                </ul>
              </section>
            </>
          )}
        </div>
      )}
    </>
  );
}
