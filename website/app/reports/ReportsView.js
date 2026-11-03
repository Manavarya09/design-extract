'use client';

import { useState } from 'react';
import { Gate, ErrorNote, PlanWall, Field, PageHead, vaultFetch, useVaultData, when } from '../agency/agency-ui';

function NewReport({ onMade }) {
  const { data } = useVaultData('/api/vault/projects');
  const [f, setF] = useState({ project_id: '', title: '', client_name: '' });
  const [state, setState] = useState({ busy: false, error: null });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    setState({ busy: true, error: null });
    const res = await vaultFetch('/api/agency/reports', { method: 'POST', body: JSON.stringify(f) });
    setState({ busy: false, error: res.ok ? null : res.body });
    if (res.ok) { setF({ project_id: '', title: '', client_name: '' }); onMade(res.body.report); }
  };
  return (
    <form className="ag-card" onSubmit={submit} aria-busy={state.busy}>
      <h2>New report</h2>
      <p className="vt-note">Built from the snapshots already in a project, so it costs no credits.</p>
      <div className="ag-cols">
        <Field id="rp-project" label="Project">
          <select id="rp-project" className="ag-select" value={f.project_id} onChange={set('project_id')} required>
            <option value="">Choose a project</option>
            {(data?.projects || []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </Field>
        <Field id="rp-client" label="Client name" hint="Optional."><input id="rp-client" className="vt-input" value={f.client_name} onChange={set('client_name')} maxLength={80} /></Field>
        <Field id="rp-title" label="Title" hint="Optional."><input id="rp-title" className="vt-input" value={f.title} onChange={set('title')} maxLength={120} /></Field>
      </div>
      <div className="ag-actions"><button type="submit" className="vt-btn vt-btn-navy" disabled={state.busy}>{state.busy ? 'Building…' : 'Build report'}</button></div>
      {state.error && (
        <>
          <ErrorNote error={state.error.error} code={state.error.code} />
          {state.error.code === 'brand_required' && <p className="vt-note"><a className="vt-link" href="/agency">Set your brand</a></p>}
        </>
      )}
    </form>
  );
}

function ShareForm({ report, onMade }) {
  const [f, setF] = useState({ password: '', expires_in_days: 14, label: '' });
  const [state, setState] = useState({ busy: false, error: null, url: null });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    setState({ busy: true, error: null, url: null });
    const res = await vaultFetch(`/api/agency/reports/${report.id}/links`, { method: 'POST', body: JSON.stringify({ ...f, expires_in_days: Number(f.expires_in_days) }) });
    setState({ busy: false, error: res.ok ? null : res.body, url: res.ok ? res.body.url : null });
    if (res.ok) { setF({ password: '', expires_in_days: 14, label: '' }); onMade(); }
  };
  return (
    <form onSubmit={submit} aria-busy={state.busy}>
      <div className="ag-cols">
        <Field id={`pw-${report.id}`} label="Password for the client" hint="At least 8 characters. Send it separately from the link.">
          <input id={`pw-${report.id}`} type="password" className="vt-input" autoComplete="new-password" value={f.password} onChange={set('password')} required minLength={8} maxLength={128} />
        </Field>
        <Field id={`ex-${report.id}`} label="Link works for">
          <select id={`ex-${report.id}`} className="ag-select" value={f.expires_in_days} onChange={set('expires_in_days')}>
            {[1, 7, 14, 30, 90].map((d) => <option key={d} value={d}>{d} day{d > 1 ? 's' : ''}</option>)}
          </select>
        </Field>
      </div>
      <div className="ag-actions"><button type="submit" className="vt-btn vt-btn-sm" disabled={state.busy}>Make a link</button></div>
      {state.url && (
        <>
          <p className="vt-note">Copy it now. It is not shown again.</p>
          <div className="ag-secret">{state.url}</div>
        </>
      )}
      {state.error && <ErrorNote error={state.error.error} code={state.error.code} />}
    </form>
  );
}

function ReportItem({ report, onDeleted }) {
  const [open, setOpen] = useState(false);
  const detail = useVaultData(open ? `/api/agency/reports/${report.id}` : null);
  const revoke = async (id) => { await vaultFetch(`/api/agency/links/${id}`, { method: 'DELETE' }); detail.refetch(); };
  const del = async () => {
    if (!window.confirm('Delete this report and its links?')) return;
    const res = await vaultFetch(`/api/agency/reports/${report.id}`, { method: 'DELETE' });
    if (res.ok) onDeleted();
  };
  const links = detail.data?.links || [];
  return (
    <div className="ag-card">
      <div className="ag-row" style={{ borderTop: 0, paddingTop: 0 }}>
        <div>
          <strong>{report.title}</strong>
          <span className="vt-meta">{report.client_name ? `${report.client_name} · ` : ''}{report.projects?.name || ''} · {when(report.created_at)}</span>
        </div>
        <div className="ag-actions" style={{ margin: 0 }}>
          <button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Hide' : 'Share'}</button>
          <button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" onClick={del}>Delete</button>
        </div>
      </div>
      {open && (
        <>
          <ShareForm report={report} onMade={detail.refetch} />
          {links.map((l) => {
            const dead = l.revoked_at || new Date(l.expires_at) < new Date();
            return (
              <div className="ag-row" key={l.id}>
                <div>
                  <strong>{l.label || 'Link'} {dead ? '(ended)' : ''}</strong>
                  <span className="vt-meta">Expires {when(l.expires_at)} · opened {l.view_count} time{l.view_count === 1 ? '' : 's'}{l.last_viewed_at ? `, last ${when(l.last_viewed_at)}` : ''}</span>
                </div>
                {!dead && <button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" onClick={() => revoke(l.id)}>Revoke</button>}
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}

export default function ReportsView() {
  const { gate, status, data, error, code, refetch } = useVaultData('/api/agency/reports');
  return (
    <>
      <PageHead title="Client" strong="reports" sub="A branded design audit you can send behind a password, or download as a PDF." />
      <Gate gate={gate} what="your reports" />
      {!gate && status === 'error' && <PlanWall error={error} code={code} />}
      {!gate && status === 'ready' && (
        <div className="ag-stack">
          <NewReport onMade={refetch} />
          {data.reports.length === 0 && <p className="vt-note">No reports yet.</p>}
          {data.reports.map((r) => <ReportItem key={r.id} report={r} onDeleted={refetch} />)}
        </div>
      )}
    </>
  );
}
