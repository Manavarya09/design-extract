'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../../../lib/api.js';
import { formatDuration, formatMs } from '../../../lib/ops/format.js';

const REFRESH_MS = 30_000;

function Bars({ points, valueKey, bad }) {
  const max = Math.max(1, ...points.map((p) => p[valueKey] || 0));
  return (
    <div className="ops-bars" role="img" aria-label={`${points.reduce((n, p) => n + (p[valueKey] || 0), 0)} in the last 24 hours`}>
      {points.map((p) => (
        <div key={p.hour} className={`ops-bar${bad ? ' ops-bar-bad' : ''}`} style={{ height: `${Math.round(((p[valueKey] || 0) / max) * 100)}%` }} title={`${new Date(p.hour).getHours()}:00 — ${p[valueKey] || 0}`} />
      ))}
    </div>
  );
}

export default function OpsView() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    try {
      const res = await apiFetch('/api/admin/ops', { cache: 'no-store' });
      if (res.status === 404) { setError('Not available for this account.'); return; }
      if (!res.ok) throw new Error(String(res.status));
      setData(await res.json());
      setError(null);
    } catch {
      setError('Could not load the ops numbers.');
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, REFRESH_MS);
    return () => clearInterval(t);
  }, [load]);

  if (error && !data) return <p className="ops-banner ops-degraded" role="alert">{error}</p>;
  if (!data) return <p className="ops-banner">Loading…</p>;

  const q = data.queues;
  const bg = q.background || {};
  const runs = data.runs?.perHour || [];
  const failures = data.failures.api || [];
  const w = data.worker;

  return (
    <>
      {error && <p className="ops-err" role="alert">{error}</p>}
      <dl className="ops-grid">
        <div className="ops-card"><dt>Live runs</dt><dd>{q.interactive.active}/{q.interactive.max} running, {q.interactive.queued} waiting</dd></div>
        <div className="ops-card"><dt>Background queue</dt><dd>{bg.monitorsDue ?? '?'} monitors, {bg.deepQueued ?? '?'} deep, {bg.bulkQueued ?? '?'} bulk, {bg.timemachineQueued ?? '?'} history</dd></div>
        <div className="ops-card"><dt>Worker</dt><dd>{w ? (w.healthy ? 'healthy' : 'not responding') : 'no heartbeat'}{w?.ageMs != null && <span className="ops-sub">last tick {formatDuration(w.ageMs / 1000)} ago, {w.running?.jobs ?? 0} job(s), {w.rssMb} MB{w.diskPaused ? ', disk paused' : ''}</span>}</dd></div>
        <div className="ops-card"><dt>Credits spent, 24h</dt><dd>{data.runs?.creditBurn24h ?? '?'}<span className="ops-sub">{Object.entries(data.runs?.creditsByTool || {}).map(([k, v]) => `${k} ${v}`).join(', ') || 'no runs'}</span></dd></div>
        <div className="ops-card"><dt>Disk free</dt><dd>{data.disk?.freeBytes == null ? '?' : `${(data.disk.freeBytes / 1024 ** 3).toFixed(1)} GB`}{data.disk?.paused && <span className="ops-sub ops-err">heavy jobs paused</span>}</dd></div>
        <div className="ops-card"><dt>API process</dt><dd>{data.process.rssMb} MB<span className="ops-sub">up {formatDuration(data.process.uptimeSeconds)}, {data.process.inflight.length} in flight, {data.http.errors5xx} 5xx</span></dd></div>
      </dl>

      <section className="ops-section"><h2>Runs per hour (last 24h)</h2><Bars points={runs} valueKey="runs" /></section>
      <section className="ops-section"><h2>Failed live runs, refunded (last 24h)</h2><Bars points={failures} valueKey="value" bad /></section>

      <section className="ops-section">
        <h2>Slowest sites</h2>
        <table className="ops-table">
          <thead><tr><th>Site</th><th>Time</th><th>When</th></tr></thead>
          <tbody>
            {data.slowest.length === 0 && <tr><td colSpan="3">Nothing yet.</td></tr>}
            {data.slowest.map((s) => <tr key={`${s.host}-${s.at}`}><td>{s.host}</td><td>{formatMs(s.ms)}</td><td>{new Date(s.at).toLocaleTimeString()}</td></tr>)}
          </tbody>
        </table>
      </section>

      <section className="ops-section">
        <h2>Readiness and breakers</h2>
        <table className="ops-table">
          <thead><tr><th>Check</th><th>State</th><th>Detail</th></tr></thead>
          <tbody>
            {(data.ready?.checks || []).map((c) => <tr key={c.name}><td>{c.name}</td><td className={c.ok ? '' : 'ops-err'}>{c.ok ? 'ok' : 'failing'}</td><td>{c.error || (c.skipped ? 'skipped' : `${c.ms} ms`)}</td></tr>)}
            {data.breakers.map((b) => <tr key={b.name}><td>circuit: {b.name}</td><td className={b.state === 'closed' ? '' : 'ops-err'}>{b.state}</td><td>{b.recentFailures} recent failures</td></tr>)}
          </tbody>
        </table>
      </section>
      <p className="ops-foot">Generated {new Date(data.generatedAt).toLocaleTimeString()}. Refreshes every {REFRESH_MS / 1000} seconds.</p>
    </>
  );
}
