'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ErrorNote, Gate, Swatch, vaultFetch } from '../projects/vault-ui';
import useAccount from '../components/account/useAccount';
import { SIMILARITY, describeDistance, groupResults, hasTerms, parseQuery } from '../../lib/dashboard/search.js';
import { hostOf } from '../../lib/vault/view.js';
import { timeAgo } from '../../lib/dashboard/summary.js';
import '../dashboard/dashboard.css';

const EXAMPLES = ['#533afd', 'Inter', '#533afd or Inter', '#0a2540, #635bff'];

function Hits({ groups }) {
  return (
    <div className="db-hits">
      {groups.map((g) => (
        <article key={g.projectId} className="db-hit">
          <div className="db-hit-head">
            <h3><a href={`/projects/view?id=${encodeURIComponent(g.projectId)}`}>{g.projectName}</a></h3>
            <span className="vt-meta">{g.pages.length} {g.pages.length === 1 ? 'page' : 'pages'} matched</span>
          </div>
          {g.pages.map((p) => (
            <div key={p.snapshotId} className="db-hit-page">
              <div className="db-row" style={{ padding: 0, border: 0 }}>
                <div className="db-row-main"><b>{hostOf(p.url)}{new URL(p.url, 'https://x.invalid').pathname.replace(/\/$/, '')}</b><span>Newest snapshot, {timeAgo(p.snapshotAt)}</span></div>
                <div className="db-row-acts"><a className="vt-link" href={`/projects/tokens?id=${encodeURIComponent(p.snapshotId)}`}>Open tokens</a></div>
              </div>
              <div className="db-hit-items">
                {p.hits.map((h) => (
                  <span key={`${h.kind}:${h.term}:${h.value}`} className={`db-hit-item ${h.kind === 'font' ? 'db-hit-font' : ''}`}>
                    {h.kind === 'color' ? <Swatch hex={h.value} size="sm" /> : null}
                    <span><b style={{ fontFamily: h.kind === 'font' ? `"${h.value}", system-ui, sans-serif` : undefined }}>{h.value}</b>
                      {h.kind === 'color' && h.term !== h.value ? <> near <code>{h.term}</code>, {describeDistance(h.distance)}</> : null}
                      {h.kind === 'color' && h.term === h.value && h.share ? <> &middot; {Math.round(h.share * 1000) / 10}% of the page</> : null}
                      {h.kind === 'font' ? ' as a font' : ''}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          ))}
        </article>
      ))}
    </div>
  );
}

export default function SearchView() {
  const { enabled, loading, user } = useAccount();
  const [q, setQ] = useState('');
  const [sim, setSim] = useState('exact');
  const [state, setState] = useState({ status: 'idle', groups: [], parsed: null, error: null, code: null });
  const first = useRef(true);

  const run = useCallback(async (query, similarity) => {
    const parsed = parseQuery(query);
    if (!hasTerms(parsed)) { setState({ status: 'idle', groups: [], parsed, error: null, code: null }); return; }
    setState((s) => ({ ...s, status: 'loading', error: null }));
    const res = await vaultFetch(`/api/vault/search?q=${encodeURIComponent(query)}&sim=${similarity}`);
    if (!res.ok) { setState({ status: 'error', groups: [], parsed, error: res.body?.error || 'Search failed.', code: res.body?.code || null }); return; }
    setState({ status: 'ready', groups: groupResults(res.body.rows), parsed: res.body.parsed || parsed, error: null, code: null });
    const url = new URL(window.location.href);
    url.searchParams.set('q', query);
    url.searchParams.set('sim', similarity);
    window.history.replaceState(null, '', url);
  }, []);

  // Restore a search from the address (?q=&sim=) once the user is known.
  useEffect(() => {
    if (!first.current || !user) return;
    first.current = false;
    const sp = new URLSearchParams(window.location.search);
    const query = sp.get('q') || '';
    const similarity = SIMILARITY.some((s) => s.id === sp.get('sim')) ? sp.get('sim') : 'exact';
    setQ(query);
    setSim(similarity);
    if (query) run(query, similarity);
  }, [user, run]);

  const gate = !enabled && !loading ? 'disabled' : loading ? 'loading' : !user ? 'signed-out' : null;
  const hasColor = state.parsed?.hexes.length > 0 || parseQuery(q).hexes.length > 0;

  const submit = (e) => { e.preventDefault(); run(q, sim); };
  const pickSim = (id) => { setSim(id); if (hasTerms(parseQuery(q))) run(q, id); };

  return (
    <>
      <div className="vt-head">
        <div>
          <h1 className="vt-title">Token <strong>search</strong></h1>
          <p className="vt-sub">Which of your projects use a colour or a font? Searches the newest snapshot of every page you have saved.</p>
        </div>
      </div>

      <Gate gate={gate} what="token search" />

      {!gate && (
        <>
          <section className="vt-card vt-tone-purple" aria-labelledby="se-form">
            <h2 id="se-form" className="sr-only" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>Search</h2>
            <form className="vt-form" onSubmit={submit} role="search">
              <label htmlFor="se-q" className="sr-only" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>Colours or fonts to find</label>
              <input id="se-q" className="vt-input" type="search" autoComplete="off" spellCheck={false} placeholder="#533afd or Inter" value={q} onChange={(e) => setQ(e.target.value)} />
              <button type="submit" className="vt-btn vt-btn-navy" disabled={state.status === 'loading'}>{state.status === 'loading' ? 'Searching…' : 'Search'}</button>
            </form>
            {hasColor && (
              <div className="db-sim" role="group" aria-label="How close a colour must be" style={{ marginTop: 14 }}>
                <span className="db-sim-label">Colour match</span>
                {SIMILARITY.map((s) => (
                  <button key={s.id} type="button" className="db-pill" aria-pressed={sim === s.id} onClick={() => pickSim(s.id)}>{s.label}</button>
                ))}
              </div>
            )}
            <div className="db-examples">
              <span className="vt-meta" style={{ color: 'var(--fg-2)' }}>Try</span>
              {EXAMPLES.map((ex) => (
                <button key={ex} type="button" className="db-pill" onClick={() => { setQ(ex); run(ex, sim); }}>{ex}</button>
              ))}
            </div>
            <p className="db-sub" style={{ marginTop: 14, color: 'var(--fg-2)' }}>Separate terms with &ldquo;or&rdquo; or commas. Anything that is not a colour is read as a font name, matched whole (Inter will not match Inter Tight).</p>
          </section>

          <div style={{ marginTop: 18 }} aria-live="polite">
            {state.status === 'error' && <ErrorNote error={state.error} code={state.code} />}
            {state.status === 'loading' && <div className="vt-skeleton" aria-hidden />}
            {state.status === 'ready' && state.groups.length === 0 && (
              <div className="vt-empty vt-tone-grey">
                <h2>Nothing matched</h2>
                <p>
                  {state.parsed?.hexes.length && sim === 'exact'
                    ? 'No project has that exact colour in its newest snapshot. Try "Looks the same" or "Same family" to find the nearest colours.'
                    : 'No project uses that in its newest snapshot.'}
                </p>
              </div>
            )}
            {state.status === 'ready' && state.groups.length > 0 && (
              <>
                <p className="vt-meta" role="status" style={{ margin: '0 0 12px' }}>
                  {state.groups.length} {state.groups.length === 1 ? 'project' : 'projects'} matched.
                </p>
                <Hits groups={state.groups} />
              </>
            )}
          </div>
        </>
      )}
    </>
  );
}
