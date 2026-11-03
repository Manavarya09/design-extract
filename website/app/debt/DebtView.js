'use client';

import { useEffect, useMemo, useState } from 'react';
import { ErrorNote, Gate, vaultFetch, useVaultData } from '../projects/vault-ui';
import { formatWhen } from '../../lib/vault/view.js';
import { byHost } from '../../lib/debt/view.js';
import { GradeChip, ReportBody, ScoreDial, TrendChart } from './parts';
import RepoBot from './RepoBot';

function Refusal({ error }) {
  if (!error) return null;
  return (
    <div>
      <ErrorNote error={error.error} code={error.code} />
      {error.code === 'pro_only' && <p className="vt-note"><a href="/pricing" className="vt-link">See Pro</a></p>}
    </div>
  );
}

export default function DebtView() {
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [fresh, setFresh] = useState(null);       // { id, target, report } from the last scan
  const [host, setHost] = useState(null);
  const history = useVaultData('/api/debt/reports?limit=200');
  const { gate, status, data, refetch } = history;

  const hosts = useMemo(() => byHost(data?.reports), [data]);
  const activeHost = host || hosts[0]?.host || null;
  const activeReports = hosts.find((h) => h.host === activeHost)?.reports || [];

  useEffect(() => { document.title = 'Design Debt — designlang'; }, []);

  async function scan(e) {
    e.preventDefault();
    if (!url.trim() || busy) return;
    setBusy(true);
    setError(null);
    const res = await vaultFetch('/api/debt/scan', { method: 'POST', body: JSON.stringify({ url: url.trim() }) });
    setBusy(false);
    if (!res.ok) { setError({ error: res.body?.error || 'Something went wrong.', code: res.body?.code }); return; }
    setFresh(res.body);
    setHost(res.body.report ? new URL(res.body.target).hostname.replace(/^www\./, '') : null);
    refetch();
  }

  return (
    <div className="db-page">
      <div className="vt-head">
        <div>
          <h1 className="vt-title">Design <strong>Debt</strong></h1>
          <p className="vt-sub">How much of a site&apos;s colour, spacing, radius and type is tokenised, what repeats itself, and what to consolidate first.</p>
        </div>
      </div>

      <Gate gate={gate} what="your design debt" />
      {!gate && (
        <div className="db-stack">
          <section className="db-start vt-tone-purple" aria-labelledby="db-start-h">
            <h2 id="db-start-h">Score a site</h2>
            <p>Reads the page and its stylesheets, then scores them out of 100 with a ranked plan. Pro keeps every score so you can chart the trend. 1 credit a scan.</p>
            <form className="vt-form" onSubmit={scan}>
              <label className="db-sr" htmlFor="db-url">Site address</label>
              <input id="db-url" className="vt-input" type="url" inputMode="url" required placeholder="https://example.com" value={url} onChange={(e) => setUrl(e.target.value)} autoComplete="off" />
              <button type="submit" className="vt-btn vt-btn-navy" disabled={busy}>{busy ? 'Reading the site…' : 'Score it (1 credit)'}</button>
            </form>
            <p className="db-label">Free in your terminal, no account:</p>
            <code className="db-cli">npx designlang debt https://example.com</code>
          </section>

          <Refusal error={error} />

          {fresh && (
            <div aria-live="polite">
              <ReportBody report={fresh.report} target={fresh.target} />
              <p className="vt-note"><a className="vt-link" href={`/debt/report?id=${encodeURIComponent(fresh.id)}`}>Open this report page</a></p>
            </div>
          )}

          {status === 'error' && <ErrorNote error={history.error} code={history.code} />}

          {hosts.length > 0 && (
            <section className="vt-card" aria-labelledby="db-hist-h">
              <div className="vt-card-head"><h2 id="db-hist-h">Your sites and repos</h2><p>{data.reports.length} saved score{data.reports.length === 1 ? '' : 's'}</p></div>
              <div className="db-hosts" role="group" aria-label="Pick a site to chart">
                {hosts.map((h) => (
                  <button key={h.host} type="button" className="db-host" aria-pressed={h.host === activeHost} onClick={() => setHost(h.host)}>
                    <ScoreDial score={h.latest.score} grade={h.latest.grade} size="sm" label={`${h.host}: ${h.latest.score ?? 'no score'}`} />
                    <span>
                      <strong>{h.host}</strong>
                      <span className="vt-meta">{h.reports.length} run{h.reports.length === 1 ? '' : 's'} &middot; {formatWhen(h.latest.created_at)}</span>
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {activeReports.length > 0 && (
            <>
              <TrendChart reports={activeReports} title={`Trend for ${activeHost}`} onPick={(id) => { window.location.href = `/debt/report?id=${encodeURIComponent(id)}`; }} />
              <section className="vt-card" aria-labelledby="db-runs-h">
                <div className="vt-card-head"><h2 id="db-runs-h">Reports for {activeHost}</h2></div>
                <ul className="db-runs">
                  {activeReports.slice(0, 20).map((r) => (
                    <li key={r.id}>
                      <span><GradeChip grade={r.grade} /> <strong>{r.score ?? '–'}</strong> <span className="vt-meta">{formatWhen(r.created_at)}</span>{r.summary?.headline ? <span className="vt-meta db-run-line">{r.summary.headline}</span> : null}</span>
                      <a className="vt-link" href={`/debt/report?id=${encodeURIComponent(r.id)}`}>Open report</a>
                    </li>
                  ))}
                </ul>
              </section>
            </>
          )}

          <RepoBot onSaved={refetch} />
        </div>
      )}
    </div>
  );
}
