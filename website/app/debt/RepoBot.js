'use client';

import { useCallback, useEffect, useState } from 'react';
import { ErrorNote, vaultFetch } from '../projects/vault-ui';
import { formatWhen } from '../../lib/vault/view.js';
import { levelText, looksLikeRepo, prErrorText } from '../../lib/debt/view.js';

function Err({ error }) {
  if (!error) return null;
  return (
    <div>
      <ErrorNote error={prErrorText(error.code, error.error)} code={error.code} />
      {error.code === 'pro_only' && <p className="vt-note"><a href="/pricing" className="vt-link">See Pro</a></p>}
    </div>
  );
}

function PlanSummary({ plan }) {
  return (
    <div className="db-diff">
      <strong>{plan.fixes} replacement{plan.fixes === 1 ? '' : 's'} in {plan.files.length} file{plan.files.length === 1 ? '' : 's'}</strong>
      <span>
        {plan.tokens} tokens read from the repo&apos;s CSS variables.
        {plan.before.score != null && plan.after.score != null ? ` Stylesheet score ${plan.before.score} to ${plan.after.score}.` : ''}
      </span>
      <ul>{plan.files.slice(0, 8).map((f) => <li key={f.path}><code>{f.path}</code> ({f.fixes})</li>)}</ul>
      {plan.files.length > 8 && <span className="vt-meta">and {plan.files.length - 8} more</span>}
    </div>
  );
}

export default function RepoBot({ onSaved }) {
  const [conns, setConns] = useState(null);
  const [available, setAvailable] = useState(true);
  const [prs, setPrs] = useState([]);
  const [repo, setRepo] = useState('');
  const [token, setToken] = useState('');
  const [level, setLevel] = useState('exact');
  const [busy, setBusy] = useState(null);       // 'connect' | `${id}:dry` | `${id}:pr`
  const [error, setError] = useState(null);
  const [results, setResults] = useState({});   // connection id -> { kind, ... }

  const load = useCallback(async () => {
    const [c, p] = await Promise.all([vaultFetch('/api/debt/connections'), vaultFetch('/api/debt/pr')]);
    if (c.ok) { setConns(c.body.connections); setAvailable(c.body.available !== false); }
    else setConns([]);
    if (p.ok) setPrs(p.body.prs);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function connect(e) {
    e.preventDefault();
    setBusy('connect');
    setError(null);
    const res = await vaultFetch('/api/debt/connections', { method: 'POST', body: JSON.stringify({ repo, token }) });
    setToken(''); // never keep the token in the page longer than the request
    setBusy(null);
    if (!res.ok) { setError({ error: res.body?.error, code: res.body?.code }); return; }
    setRepo('');
    load();
  }

  async function run(id, dry) {
    setBusy(`${id}:${dry ? 'dry' : 'pr'}`);
    setError(null);
    const res = await vaultFetch('/api/debt/pr', { method: 'POST', body: JSON.stringify({ connection_id: id, level, dry_run: dry }) });
    setBusy(null);
    if (!res.ok) { setError({ error: res.body?.error, code: res.body?.code }); return; }
    setResults((r) => ({ ...r, [id]: res.body }));
    if (!dry && res.body.pr) { load(); onSaved?.(); }
  }

  async function disconnect(id) {
    if (!window.confirm('Disconnect this repository and delete the stored token?')) return;
    const res = await vaultFetch(`/api/debt/connections?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (!res.ok) setError({ error: res.body?.error, code: res.body?.code });
    load();
  }

  return (
    <section className="vt-card" aria-labelledby="db-bot-h">
      <div className="vt-card-head"><h2 id="db-bot-h">Cleanup PR bot</h2><p>Pro &middot; 3 credits per pull request</p></div>
      <p className="db-help">
        Connect a repository you can write to. The bot runs Brand Check with the tokens your CSS already defines and opens a <strong>draft</strong> pull
        request from a new <code>designlang/</code> branch that swaps hardcoded values for those tokens. It never merges and never touches another branch.
      </p>

      {!available && <p className="vt-error" role="alert">Repo connections are not turned on for this server yet.</p>}

      <form className="db-form" onSubmit={connect} autoComplete="off" style={{ marginTop: 16 }}>
        <label className="db-field" htmlFor="db-repo">Repository
          <input id="db-repo" className="vt-input" placeholder="owner/name" value={repo} onChange={(e) => setRepo(e.target.value)} required autoCapitalize="off" spellCheck={false} />
        </label>
        <label className="db-field" htmlFor="db-token">Fine-grained token
          <input id="db-token" className="vt-input" type="password" placeholder="github_pat_…" value={token} onChange={(e) => setToken(e.target.value)} required autoComplete="off" spellCheck={false} />
        </label>
        <div className="db-help">
          Create it at GitHub, Settings, Developer settings, Fine-grained tokens. Choose <em>Only select repositories</em> and pick this one, with:
          <ul><li>Contents: read and write</li><li>Pull requests: read and write</li></ul>
          It is stored encrypted and is never shown again.
        </div>
        <div><button type="submit" className="vt-btn vt-btn-navy" disabled={busy === 'connect' || !available || !looksLikeRepo(repo)}>{busy === 'connect' ? 'Checking…' : 'Connect'}</button></div>
      </form>

      <Err error={error} />

      {conns && conns.length > 0 && (
        <>
          <label className="db-field" htmlFor="db-level" style={{ marginTop: 18, maxWidth: 420 }}>What to replace
            <select id="db-level" className="vt-select" value={level} onChange={(e) => setLevel(e.target.value)}>
              <option value="exact">Exact matches only</option>
              <option value="near">Exact and near matches</option>
            </select>
          </label>
          <p className="db-help">{levelText(level)}</p>
          <ul className="db-repos">
            {conns.map((c) => {
              const r = results[c.id];
              return (
                <li key={c.id} className="db-repo">
                  <div className="db-repo-top"><strong>{c.repo}</strong><span className="vt-meta">token ending {c.token_hint}{c.last_used_at ? ` · used ${formatWhen(c.last_used_at)}` : ''}</span></div>
                  <div className="db-actions">
                    <button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" onClick={() => run(c.id, true)} disabled={!!busy}>{busy === `${c.id}:dry` ? 'Reading the repo…' : 'Preview changes (free)'}</button>
                    <button type="button" className="vt-btn vt-btn-sm" onClick={() => run(c.id, false)} disabled={!!busy}>{busy === `${c.id}:pr` ? 'Opening the PR…' : 'Open draft PR (3 credits)'}</button>
                    <button type="button" className="vt-link" onClick={() => disconnect(c.id)}>Disconnect</button>
                  </div>
                  <div aria-live="polite">
                    {r?.empty && <p className="db-ok">{r.message}</p>}
                    {r?.dry_run && <PlanSummary plan={r.plan} />}
                    {r?.pr && (
                      <>
                        <p className="db-ok">Draft pull request #{r.pr.number} opened: <a href={r.pr.url} target="_blank" rel="noreferrer">view on GitHub</a></p>
                        <PlanSummary plan={r.plan} />
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {prs.length > 0 && (
        <>
          <h3 style={{ margin: '22px 0 8px', fontSize: 15 }}>Pull requests opened</h3>
          <ul className="db-runs">
            {prs.map((p) => (
              <li key={p.id}>
                <span><strong>{p.repo}</strong> <span className="vt-meta">#{p.pr_number} &middot; {p.fixes} replacements &middot; {p.score_before ?? '–'} to {p.score_after ?? '–'} &middot; {formatWhen(p.created_at)}</span></span>
                <a className="vt-link" href={p.pr_url} target="_blank" rel="noreferrer">Open on GitHub</a>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
