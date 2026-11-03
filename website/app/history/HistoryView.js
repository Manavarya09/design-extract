'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ErrorNote, Gate, vaultFetch } from '../projects/vault-ui';
import useAccount from '../components/account/useAccount';
import { SOURCE_LABEL, TOOL_LABEL, hostOfUrl, rerunTarget, reopenHref, timeAgo } from '../../lib/dashboard/summary.js';
import '../dashboard/dashboard.css';

const PAGE = 30;

function RunRow({ run, busy, onRerun }) {
  const reopen = reopenHref(run);
  const target = rerunTarget(run);
  const when = new Date(run.created_at);
  return (
    <li>
      <div className="db-row">
        <div className="db-row-main">
          <b>{hostOfUrl(run.url)}</b>
          <span title={when.toLocaleString('en-GB')}>
            {TOOL_LABEL[run.tool] || run.tool} &middot; {SOURCE_LABEL[run.source] || run.source} &middot; {timeAgo(run.created_at)}
            {run.project_name ? <> &middot; in {run.project_name}</> : null}
          </span>
        </div>
        <div className="db-row-acts">
          {run.units > 1 && <span className="db-chip">{run.units} credits</span>}
          {reopen
            ? <a className="vt-link" href={reopen}>Open</a>
            : <span className="vt-meta">Not saved</span>}
          {run.snapshot_id && <a className="vt-link" href={`/projects/tokens?id=${encodeURIComponent(run.snapshot_id)}`}>Tokens</a>}
          {target.type === 'project'
            ? <button type="button" className="vt-link db-link-btn" disabled={busy} onClick={() => onRerun(run)}>{busy ? 'Reading…' : 'Re-run (1 credit)'}</button>
            : <a className="vt-link" href={target.href}>Re-run</a>}
        </div>
      </div>
    </li>
  );
}

export default function HistoryView() {
  const { enabled, loading, user } = useAccount();
  const [runs, setRuns] = useState([]);
  const [more, setMore] = useState(false);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [note, setNote] = useState(null);

  const load = useCallback(async (before) => {
    setStatus(before ? 'more' : 'loading');
    const res = await vaultFetch(`/api/vault/runs?limit=${PAGE}${before ? `&before=${before}` : ''}`);
    if (!res.ok) { setStatus('error'); setError(res.body); return; }
    setError(null);
    setRuns((cur) => (before ? [...cur, ...res.body.runs] : res.body.runs));
    setMore(!!res.body.more);
    setStatus('ready');
  }, []);

  useEffect(() => { if (user) load(null); }, [user, load]);

  const rerun = async (run) => {
    setBusyId(run.id); setNote(null); setError(null);
    const res = await vaultFetch(`/api/vault/projects/${encodeURIComponent(run.project_id)}/rerun`, { method: 'POST', body: JSON.stringify({ url: run.url }) });
    setBusyId(null);
    if (!res.ok) { setError(res.body); return; }
    setNote(res.body.duplicate ? 'Nothing changed since the last snapshot, so nothing new was saved.' : 'Read again and saved a new snapshot.');
    load(null);
  };

  const shown = useMemo(() => {
    const f = filter.trim().toLowerCase();
    return f ? runs.filter((r) => `${r.url} ${r.project_name || ''}`.toLowerCase().includes(f)) : runs;
  }, [runs, filter]);

  const gate = !enabled && !loading ? 'disabled' : loading ? 'loading' : !user ? 'signed-out' : null;

  return (
    <>
      <div className="vt-head">
        <div>
          <h1 className="vt-title">Read <strong>history</strong></h1>
          <p className="vt-sub">Every read on your account, newest first. Open what it saved, or run it again.</p>
        </div>
        <a className="vt-btn vt-btn-quiet" href="/dashboard">Dashboard</a>
      </div>

      <Gate gate={gate} what="your history" />
      {!gate && status === 'error' && <ErrorNote error={error?.error || 'Could not load your history.'} code={error?.code} />}
      {!gate && error && status !== 'error' && <ErrorNote error={error.error} code={error.code} />}
      {note && <p className="db-note-ok" role="status">{note}</p>}

      {!gate && (status === 'loading' || status === 'idle') && <div className="vt-skeleton" aria-hidden />}

      {!gate && (status === 'ready' || status === 'more') && (
        <section className="vt-card" aria-labelledby="hi-list">
          <div className="vt-card-head">
            <h2 id="hi-list">{runs.length} {runs.length === 1 ? 'read' : 'reads'}{more ? ' so far' : ''}</h2>
          </div>
          {runs.length > 0 && (
            <div className="db-toolbar">
              <label className="sr-only" htmlFor="hi-q" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>Filter by site</label>
              <input id="hi-q" className="vt-input" type="search" autoComplete="off" placeholder="Filter by site or project" value={filter} onChange={(e) => setFilter(e.target.value)} />
            </div>
          )}
          {runs.length === 0 ? (
            <p className="db-empty">No reads yet. <a className="vt-link" href="/">Read a site</a> and it will show up here.</p>
          ) : shown.length === 0 ? (
            <p className="db-empty" role="status">Nothing in the loaded reads matches that.{more ? ' Load more to look further back.' : ''}</p>
          ) : (
            <ul className="db-list">
              {shown.map((r) => <RunRow key={r.id} run={r} busy={busyId === r.id} onRerun={rerun} />)}
            </ul>
          )}
          {more && (
            <div className="db-more">
              <button type="button" className="vt-btn vt-btn-quiet" disabled={status === 'more'} onClick={() => load(runs[runs.length - 1]?.id)}>
                {status === 'more' ? 'Loading…' : 'Load more'}
              </button>
            </div>
          )}
        </section>
      )}
    </>
  );
}
