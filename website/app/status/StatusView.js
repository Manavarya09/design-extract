'use client';

import { useEffect, useState } from 'react';
import { API_BASE } from '../../lib/api.js';
import { formatDuration, formatMs, STATE_LABEL } from '../../lib/ops/format.js';

const REFRESH_MS = 20_000;

export default function StatusView() {
  const [status, setStatus] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let stop = false;
    async function load() {
      try {
        const res = await fetch(`${API_BASE}/api/status`, { cache: 'no-cache' });
        if (!res.ok) throw new Error(String(res.status));
        const body = await res.json();
        if (!stop) { setStatus(body); setFailed(false); }
      } catch {
        if (!stop) setFailed(true);
      }
    }
    load();
    const t = setInterval(load, REFRESH_MS);
    return () => { stop = true; clearInterval(t); };
  }, []);

  const state = failed ? 'down' : status?.state;

  return (
    <>
      <p className={`ops-banner ops-${state || 'loading'}`} role="status">
        {failed ? 'The status service cannot be reached right now.' : state ? STATE_LABEL[state] : 'Checking…'}
      </p>
      {status && !failed && (
        <dl className="ops-grid">
          <div className="ops-card"><dt>Uptime</dt><dd>{formatDuration(status.uptimeSeconds)}</dd></div>
          <div className="ops-card"><dt>Live runs</dt><dd>{status.queue.live.active} running, {status.queue.live.waiting} waiting</dd></div>
          <div className="ops-card"><dt>Background queue</dt><dd>{status.queue.background == null ? 'unknown' : `${status.queue.background} waiting`}</dd></div>
          <div className="ops-card">
            <dt>Monitor worker</dt>
            <dd>{status.worker.healthy == null ? 'unknown' : status.worker.healthy ? 'running' : 'not responding'}
              {status.worker.lastTickAgeSeconds != null && <span className="ops-sub">last check-in {formatDuration(status.worker.lastTickAgeSeconds)} ago</span>}</dd>
          </div>
          <div className="ops-card"><dt>Typical run (p50)</dt><dd>{formatMs(status.extraction.p50Ms)}</dd></div>
          <div className="ops-card"><dt>Slow run (p95)</dt><dd>{formatMs(status.extraction.p95Ms)}<span className="ops-sub">{status.extraction.samples} recent runs</span></dd></div>
        </dl>
      )}
      <p className="ops-foot">Updated {status && !failed ? new Date(status.updatedAt).toLocaleTimeString() : '—'}. Refreshes every {REFRESH_MS / 1000} seconds.</p>
    </>
  );
}
