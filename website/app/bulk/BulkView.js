'use client';

import { useCallback, useState } from 'react';
import { Gate, ErrorNote, PlanWall, Field, PageHead, vaultFetch, useVaultData, usePolling, when } from '../agency/agency-ui';
import { apiFetch } from '../../lib/api.js';

function NewBatch({ maxUrls, onQueued }) {
  const { data } = useVaultData('/api/vault/projects');
  const [text, setText] = useState('');
  const [project, setProject] = useState('');
  const [label, setLabel] = useState('');
  const [state, setState] = useState({ busy: false, error: null, note: null });

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    if (file) setText(await file.text());
  };
  const submit = async (e) => {
    e.preventDefault();
    setState({ busy: true, error: null, note: null });
    const res = await vaultFetch('/api/agency/bulk', {
      method: 'POST',
      body: JSON.stringify({ csv: text, label: label || undefined, project_id: project || undefined }),
    });
    if (!res.ok) { setState({ busy: false, error: res.body, note: null }); return; }
    const b = res.body;
    const skipped = (b.rejected?.length || 0) + (b.duplicates || 0);
    setState({ busy: false, error: null, note: `Queued ${b.queued} page${b.queued === 1 ? '' : 's'}${skipped ? `, skipped ${skipped}` : ''}${b.truncated ? `. Only the first ${maxUrls} were taken` : ''}.` });
    setText('');
    onQueued();
  };

  return (
    <form className="ag-card" onSubmit={submit} aria-busy={state.busy}>
      <h2>Queue pages</h2>
      <p className="vt-note">One address per line, or a CSV with a url column. Up to {maxUrls} at a time. Each page costs one credit, returned if the read fails. Pages on one site are read one after another.</p>
      <Field id="bk-urls" label="Addresses"><textarea id="bk-urls" className="vt-input ag-text" value={text} onChange={(e) => setText(e.target.value)} placeholder={'https://example.com\nhttps://example.com/pricing'} required /></Field>
      <div className="ag-cols">
        <Field id="bk-file" label="Or upload a CSV"><input id="bk-file" type="file" accept=".csv,text/csv,text/plain" onChange={onFile} /></Field>
        <Field id="bk-project" label="Save into" hint="Leave empty to use or make a project for each site.">
          <select id="bk-project" className="ag-select" value={project} onChange={(e) => setProject(e.target.value)}>
            <option value="">A project per site</option>
            {(data?.projects || []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </Field>
        <Field id="bk-label" label="Label" hint="Optional."><input id="bk-label" className="vt-input" value={label} onChange={(e) => setLabel(e.target.value)} maxLength={80} /></Field>
      </div>
      <div className="ag-actions">
        <button type="submit" className="vt-btn vt-btn-navy" disabled={state.busy}>{state.busy ? 'Checking addresses…' : 'Queue them'}</button>
        {state.note && <span className="ag-ok" role="status">{state.note}</span>}
      </div>
      {state.error && <ErrorNote error={state.error.error} code={state.error.code} />}
    </form>
  );
}

function Batch({ batch, onChange }) {
  const p = batch.progress;
  const [open, setOpen] = useState(false);
  const detail = useVaultData(open ? `/api/agency/bulk/${batch.id}` : null);
  const pct = p.total ? Math.round((p.finished / p.total) * 100) : 0;
  const cancel = async () => { await vaultFetch(`/api/agency/bulk/${batch.id}`, { method: 'DELETE' }); onChange(); detail.refetch(); };
  const download = async () => {
    const res = await apiFetch(`/api/agency/bulk/${batch.id}/export`);
    if (!res.ok) return;
    const url = URL.createObjectURL(await res.blob());
    const a = Object.assign(document.createElement('a'), { href: url, download: `bulk-${batch.id.slice(0, 8)}.zip` });
    a.click();
    URL.revokeObjectURL(url);
  };
  usePolling(detail.refetch, open && p.active);
  return (
    <div className="ag-card">
      <div className="ag-row" style={{ borderTop: 0, paddingTop: 0 }}>
        <div>
          <strong>{batch.label || `Batch of ${p.total}`}</strong>
          <span className="vt-meta">{when(batch.created_at)} · {p.done} done, {p.failed} failed{p.skipped ? `, ${p.skipped} skipped` : ''}, {p.queued + p.running} waiting</span>
        </div>
        <div className="ag-actions" style={{ margin: 0 }}>
          {p.active && <button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" onClick={cancel}>Cancel the rest</button>}
          {p.done > 0 && <button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" onClick={download}>Download ZIP</button>}
          <button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Hide' : 'Details'}</button>
        </div>
      </div>
      <div className="ag-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Batch progress"><i style={{ width: `${pct}%` }} /></div>
      {open && (detail.data?.jobs || []).map((j) => (
        <div className="ag-row" key={j.id}>
          <div><strong>{j.url}</strong>{j.error ? <span className="vt-meta ag-status-failed">{j.error}</span> : null}</div>
          <span className={`vt-chip vt-chip-kind ag-status-${j.status}`}>{j.status}</span>
        </div>
      ))}
    </div>
  );
}

export default function BulkView() {
  const { gate, status, data, error, code, refetch } = useVaultData('/api/agency/bulk');
  const quiet = useCallback(async () => {
    // Refresh the list without flashing the loading state.
    await refetch();
  }, [refetch]);
  usePolling(quiet, status === 'ready' && data.batches.some((b) => b.progress.active), 4000);
  return (
    <>
      <PageHead title="Bulk" strong="extraction" sub="Read a list of pages in the background and come back to the results." />
      <Gate gate={gate} what="bulk extraction" />
      {!gate && status === 'error' && <PlanWall error={error} code={code} />}
      {!gate && status === 'ready' && (
        <div className="ag-stack">
          <NewBatch maxUrls={data.max_urls} onQueued={refetch} />
          {data.batches.length === 0 && <p className="vt-note">No batches yet.</p>}
          {data.batches.map((b) => <Batch key={b.id} batch={b} onChange={refetch} />)}
        </div>
      )}
    </>
  );
}
