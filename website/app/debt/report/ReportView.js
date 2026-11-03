'use client';

import { useEffect, useState } from 'react';
import { ErrorNote, Gate, vaultFetch, useVaultData } from '../../projects/vault-ui';
import { ReportBody, TrendChart } from '../parts';

export default function ReportView() {
  const [id, setId] = useState(undefined);
  useEffect(() => { setId(new URLSearchParams(window.location.search).get('id') || ''); }, []);
  const { gate, status, data, error, code } = useVaultData(id ? `/api/debt/reports/${encodeURIComponent(id)}` : null);
  const row = data?.report;
  const [history, setHistory] = useState([]);
  const [removed, setRemoved] = useState(false);

  useEffect(() => {
    if (!row?.host) return;
    vaultFetch(`/api/debt/reports?host=${encodeURIComponent(row.host)}&limit=60`).then((r) => { if (r.ok) setHistory(r.body.reports); });
  }, [row?.host]);

  async function remove() {
    if (!window.confirm('Delete this report from your history?')) return;
    const res = await vaultFetch(`/api/debt/reports/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.ok) setRemoved(true);
  }

  return (
    <div className="db-page">
      <a href="/debt" className="vt-crumb">&larr; Design Debt</a>
      <Gate gate={gate} what="this report" />
      {id === '' && <p className="vt-note">No report selected. <a className="vt-link" href="/debt">Go to your scores</a>.</p>}
      {!gate && status === 'error' && <ErrorNote error={error} code={code} />}
      {removed && <p className="db-ok">Deleted. <a href="/debt">Back to your scores</a>.</p>}
      {!gate && row && !removed && (
        <div className="db-stack">
          <ReportBody report={row.report} target={row.target} when={row.created_at} />
          <TrendChart reports={history} title={`Trend for ${row.host}`} onPick={(rid) => { window.location.href = `/debt/report?id=${encodeURIComponent(rid)}`; }} />
          <div><button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" onClick={remove}>Delete this report</button></div>
        </div>
      )}
    </div>
  );
}
