'use client';

import { useEffect, useState } from 'react';
import { ago, fetchLog, pageUrlFor, refFromLocation } from '../../../lib/changelog/client.js';
import '../log.css';

export default function EmbedCard() {
  const [s, setS] = useState({ status: 'loading' });
  const [ref, setRef] = useState(null);

  useEffect(() => {
    const r = refFromLocation();
    setRef(r);
    if (!r) { setS({ status: 'missing' }); return; }
    fetchLog(r, { limit: 1 }).then((res) => setS(res.status === 'ok' ? { status: 'ok', ...res.data } : { status: res.status }));
  }, []);

  if (s.status !== 'ok') return <div className="cl-embed-page"><p className="cl-note" style={{ margin: 0 }}>{s.status === 'loading' ? 'Loading' : 'Changelog unavailable'}</p></div>;
  const e = s.entries[0];
  const swatches = (e?.payload?.color || []).filter((c) => c.to || c.from).slice(0, 2);
  const href = pageUrlFor(s.log.listed && s.log.slug ? s.log.slug : ref);

  return (
    <div className="cl-embed-page">
      <style>{'.nav-wrap, footer { display: none !important; } html, body { background: transparent !important; }'}</style>
      <a href={href} target="_top" style={{ textDecoration: 'none', color: 'inherit' }}>
        <div className="cl-card">
          <div className="cl-meta">
            <span className="cl-date">{e ? `Last change ${ago(e.occurred_at)}` : 'No changes yet'}</span>
            {e && <span className={`cl-sev cl-sev-${e.severity}`}>{e.severity}</span>}
          </div>
          <p className="cl-headline" style={{ fontSize: 16 }}>{e ? e.headline : `${s.log.host} design changelog`}</p>
          {swatches.length > 0 && (
            <div className="cl-swatches" style={{ marginTop: 10 }}>
              {swatches.map((c, i) => (
                <span className="cl-sw" key={i}>
                  {c.from && <span className="cl-chip" style={{ background: c.from }} />}
                  {c.from && c.to && <span className="cl-arrow">&rarr;</span>}
                  {c.to && <span className="cl-chip" style={{ background: c.to }} />}
                  <span className="cl-hex">{c.to || c.from}</span>
                </span>
              ))}
            </div>
          )}
          <p className="cl-lbl" style={{ margin: '10px 0 0' }}>Design changelog by designlang</p>
        </div>
      </a>
    </div>
  );
}
