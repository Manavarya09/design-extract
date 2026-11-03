'use client';

import { useEffect, useMemo, useState } from 'react';
import { ErrorNote, Gate, Swatch, vaultFetch, useVaultData } from '../vault-ui';
import { CreateShare } from '../../components/share/SharePanel';
import useCopy from '../../components/share/useCopy';
import { EXPORT_FORMATS, TOKEN_CATEGORIES, countByCategory, filterRows, tokenRows } from '../../../lib/dashboard/tokens.js';
import { formatWhen, hostOf } from '../../../lib/vault/view.js';
import '../../dashboard/dashboard.css';

function useQueryParam(name) {
  const [value, setValue] = useState(undefined);
  useEffect(() => { setValue(new URLSearchParams(window.location.search).get(name) || ''); }, [name]);
  return value;
}

// A small picture of the token where it helps.
function Preview({ row }) {
  if (row.category === 'color') return <Swatch hex={row.hex} size="sm" />;
  if (row.category === 'radius') {
    return <span aria-hidden style={{ display: 'block', width: 28, height: 28, border: '2px solid var(--purple)', borderRadius: row.value, background: 'var(--purple-tint)' }} />;
  }
  if (row.category === 'shadow') {
    return <span aria-hidden style={{ display: 'block', width: 28, height: 28, borderRadius: 8, background: '#fff', boxShadow: row.value }} />;
  }
  if (row.category === 'spacing') {
    return <span aria-hidden style={{ display: 'block', height: 10, width: Math.min(parseFloat(row.value) || 4, 96), minWidth: 4, borderRadius: 999, background: 'var(--purple)' }} />;
  }
  if (row.category === 'type' && row.css.startsWith('font-')) {
    return <span aria-hidden style={{ fontFamily: `"${row.value}", system-ui, sans-serif`, fontSize: 20, fontWeight: 600, lineHeight: 1 }}>Aa</span>;
  }
  if (row.category === 'type') {
    return <span aria-hidden style={{ fontSize: Math.min(parseFloat(row.value) || 14, 28), fontWeight: 600, lineHeight: 1 }}>Aa</span>;
  }
  return null;
}

function TokenTable({ rows }) {
  const [copied, copy] = useCopy();
  if (!rows.length) return <p className="db-empty" role="status">No tokens match. Clear the search or pick another group.</p>;
  return (
    <div className="db-tablewrap" tabIndex={0} role="region" aria-label="Tokens">
      <table className="db-table">
        <thead>
          <tr><th scope="col">Token</th><th scope="col">Value</th><th scope="col" className="db-col-detail">Detail</th><th scope="col"><span className="sr-only" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>Copy</span></th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td><div className="db-cell-swatch"><Preview row={r} /><span style={{ fontWeight: 600 }}>{r.name}</span></div></td>
              <td><code>{r.value}</code></td>
              <td className="db-col-detail db-cell-detail">{r.detail}</td>
              <td style={{ textAlign: 'right' }}>
                <button type="button" className="db-copy" onClick={() => copy(r.value, r.id)} aria-label={`Copy ${r.name}: ${r.value}`}>
                  {copied === r.id ? 'Copied' : 'Copy'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ExportCard({ rows, host, scopeLabel }) {
  const [format, setFormat] = useState('css');
  const [copied, copy] = useCopy();
  const fmt = EXPORT_FORMATS.find((f) => f.id === format);
  const text = useMemo(() => fmt.make(rows), [fmt, rows]);

  const download = () => {
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${host || 'tokens'}-${format}.${fmt.ext}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <section className="vt-card vt-tone-lime" aria-labelledby="tk-exp">
      <div className="vt-card-head"><h2 id="tk-exp" style={{ color: 'var(--navy)' }}>Copy as</h2><p style={{ color: 'var(--navy)', opacity: .8 }}>{rows.length} tokens{scopeLabel}</p></div>
      <div className="db-tabs" role="group" aria-label="Format">
        {EXPORT_FORMATS.map((f) => (
          <button key={f.id} type="button" className="db-pill" aria-pressed={format === f.id} onClick={() => setFormat(f.id)}>{f.label}</button>
        ))}
      </div>
      <pre className="db-code" tabIndex={0} aria-label={`${fmt.label} output`}><code>{text}</code></pre>
      <div className="db-foot">
        <button type="button" className="vt-btn vt-btn-navy" onClick={() => copy(text, 'all')} disabled={!rows.length}>{copied === 'all' ? 'Copied' : `Copy ${fmt.label}`}</button>
        <button type="button" className="vt-btn vt-btn-quiet" onClick={download} disabled={!rows.length}>Download</button>
      </div>
    </section>
  );
}

export default function TokensView() {
  const id = useQueryParam('id');
  const { gate, status, data, error, code } = useVaultData(id ? `/api/vault/snapshots/${encodeURIComponent(id)}` : null);
  const snap = data?.snapshot;
  const [timeline, setTimeline] = useState([]);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('all');

  // The project's other snapshots, for the picker. Best effort.
  useEffect(() => {
    if (!snap?.project_id) return;
    let live = true;
    vaultFetch(`/api/vault/projects/${encodeURIComponent(snap.project_id)}?snapshot=${snap.id}`).then((res) => {
      if (live && res.ok) setTimeline(res.body.timeline || []);
    });
    return () => { live = false; };
  }, [snap?.project_id, snap?.id]);

  const rows = useMemo(() => tokenRows(snap?.data), [snap]);
  const counts = useMemo(() => countByCategory(rows), [rows]);
  const shown = useMemo(() => filterRows(rows, { q, category }), [rows, q, category]);
  const filtered = q.trim() !== '' || category !== 'all';
  const host = snap ? hostOf(snap.url) : '';

  if (id === '') {
    return (
      <div className="vt-empty vt-tone-grey">
        <h2>No snapshot chosen</h2>
        <p>Open a project, then choose a snapshot to explore its tokens.</p>
        <a className="vt-btn vt-btn-navy" href="/projects">Go to projects</a>
      </div>
    );
  }

  return (
    <>
      {snap?.project_id
        ? <a href={`/projects/view?id=${encodeURIComponent(snap.project_id)}`} className="vt-crumb">&larr; Back to the project</a>
        : <a href="/projects" className="vt-crumb">&larr; All projects</a>}
      <Gate gate={gate} what="this snapshot" />
      {!gate && status === 'error' && <ErrorNote error={error} code={code} />}
      {!gate && (status === 'loading' || status === 'idle') && <div className="vt-skeleton" aria-hidden />}

      {snap && (
        <>
          <div className="vt-head">
            <div style={{ minWidth: 0 }}>
              <h1 className="vt-title">Token <strong>Explorer</strong></h1>
              <p className="vt-sub">{host} &middot; {rows.length} tokens from the snapshot of {formatWhen(snap.created_at)}</p>
            </div>
            {timeline.length > 1 && (
              <label className="vt-field" style={{ minWidth: 220 }}>Snapshot
                <select className="vt-select" value={snap.id} onChange={(e) => { window.location.href = `/projects/tokens?id=${encodeURIComponent(e.target.value)}`; }}>
                  {timeline.map((s) => <option key={s.id} value={s.id}>{formatWhen(s.created_at)}{s.label ? `, ${s.label}` : ''}</option>)}
                </select>
              </label>
            )}
          </div>

          <div className="db-bento">
            <section className="vt-card db-span-12" aria-labelledby="tk-list">
              <h2 id="tk-list" className="sr-only" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>Tokens</h2>
              <div className="db-toolbar">
                <label className="sr-only" htmlFor="tk-q" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>Search tokens</label>
                <input id="tk-q" className="vt-input" type="search" autoComplete="off" placeholder="Search by name or value, e.g. #533afd or 12px" value={q} onChange={(e) => setQ(e.target.value)} />
                <div className="db-pills" role="group" aria-label="Group">
                  <button type="button" className="db-pill" aria-pressed={category === 'all'} onClick={() => setCategory('all')}>All <i>{rows.length}</i></button>
                  {TOKEN_CATEGORIES.filter((c) => counts[c.id]).map((c) => (
                    <button key={c.id} type="button" className="db-pill" aria-pressed={category === c.id} onClick={() => setCategory(c.id)}>{c.label} <i>{counts[c.id]}</i></button>
                  ))}
                </div>
              </div>
              <p className="vt-meta" role="status" aria-live="polite" style={{ margin: '0 0 12px' }}>Showing {shown.length} of {rows.length}</p>
              <TokenTable rows={shown} />
            </section>

            <div className="db-span-7"><ExportCard rows={shown} host={host} scopeLabel={filtered ? ' (filtered)' : ''} /></div>

            <section className="vt-card vt-tone-purple db-span-5" aria-labelledby="tk-share">
              <div className="vt-card-head"><h2 id="tk-share" style={{ color: 'var(--navy)' }}>Share this snapshot</h2></div>
              <p className="db-sub" style={{ color: 'var(--navy)', marginBottom: 16 }}>A read-only page with the colours, type and spacing. No project name, no history.</p>
              <CreateShare kind="snapshot" a={snap.id} />
            </section>
          </div>
        </>
      )}
    </>
  );
}
