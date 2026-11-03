'use client';

import { useEffect, useState } from 'react';
import { apiUrl, ago } from '../../lib/changelog/client.js';
import './log.css';

export default function LogDirectory() {
  const [logs, setLogs] = useState(null);

  useEffect(() => {
    fetch(apiUrl('/api/log/listed'))
      .then((r) => (r.ok ? r.json() : { logs: [] }))
      .then((d) => setLogs(d.logs || []))
      .catch(() => setLogs([]));
  }, []);

  if (logs === null) return <p className="cl-note" aria-live="polite">Loading&hellip;</p>;
  if (!logs.length) {
    return (
      <div className="cl-empty">
        <h2>No public changelogs yet</h2>
        <p>Owners publish theirs from a monitored project, then verify their domain to be listed here.</p>
      </div>
    );
  }
  return (
    <div className="cl-grid">
      {logs.map((l) => (
        <a className="cl-tile" key={l.id} href={`/log/${l.slug}`}>
          <span className="cl-pill">&#10003; Verified owner</span>
          <h2 style={{ marginTop: 12 }}>{l.title}</h2>
          <div className="cl-hex">{l.host}</div>
          <p>{l.latest ? `${l.latest.headline} · ${ago(l.latest.occurred_at)}` : 'No changes yet'}</p>
        </a>
      ))}
    </div>
  );
}
