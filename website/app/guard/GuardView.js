'use client';

// /guard: the Brand Guard home. Setup steps first (until they are done), then
// the scores, the drift chart, what keeps going off brand, recent PR checks,
// and the rules editor. Signed-out visitors see a labelled example workspace.

import { useEffect, useMemo, useState } from 'react';
import { Gate, ErrorNote, vaultFetch, useVaultData } from '../projects/vault-ui';
import { useCurrentWorkspaceId } from '../components/workspace/useWorkspaces';
import { DEMO_PAYLOAD } from '../../lib/guard/demo.js';
import Setup from './Setup';
import RulesEditor from './RulesEditor';
import { DriftChart, Meter, ScoreTile, Swatch, when } from './parts';
import './guard.css';

const CONCLUSION = { success: 'On brand', neutral: 'Findings', failure: 'Blocked', skipped: 'Skipped' };

function Intro({ onDemo }) {
  return (
    <section className="gd-intro vt-tone-purple" aria-labelledby="gd-intro-h">
      <h2 id="gd-intro-h">Your AI can&apos;t go off-brand.</h2>
      <p>Pick your brand once. Every coding agent on the team reads it over MCP, every pull request is checked against it with a one-click fix, and the live site is scored against it on a schedule.</p>
      <ol className="gd-intro-steps">
        <li><strong>Choose the brand</strong><span>a saved snapshot of your site, plus an optional tuned token system</span></li>
        <li><strong>Connect your editor</strong><span>Cursor, Claude Code, VS Code, Windsurf or Codex, one paste</span></li>
        <li><strong>Guard pull requests</strong><span>a GitHub check with inline annotations and a Fix button</span></li>
      </ol>
      <div className="gd-actions">
        <button type="button" className="vt-btn vt-btn-navy" onClick={onDemo}>See an example workspace</button>
        <a className="vt-btn vt-btn-quiet" href="/pricing">Pro and Team plans</a>
      </div>
    </section>
  );
}

function Dashboard({ data }) {
  const { scores, usage } = data;
  return (
    <>
      <div className="gd-bento">
        <ScoreTile label="Pull requests, last 30 days" value={scores.repos} sub={scores.checks30 ? `${scores.checks30} checks` : 'No checks yet'} tone="purple" />
        <ScoreTile label="Live site" value={scores.site} sub={data.brand?.alertThreshold != null ? `Alerts below ${data.brand.alertThreshold}` : 'Add a monitor to score it'} tone="lime" />
        <div className="gd-tile vt-tone-grey">
          <span className="gd-tile-label">PR checks this month</span>
          <span className="gd-tile-num">{usage.used}<small>{usage.limit ? `/${usage.limit}` : ''}</small></span>
          <Meter used={usage.used} limit={usage.limit} />
          <p>{usage.limit ? 'Monthly allowance, not credits. Re-runs on the same commit are free.' : 'Included on Pro and Team.'}</p>
        </div>
      </div>

      <section className="vt-card" aria-labelledby="gd-drift-h">
        <div className="vt-card-head"><h2 id="gd-drift-h">Brand score over time</h2><p>Daily average, 30 days</p></div>
        <DriftChart series={data.series} />
      </section>

      <div className="gd-two">
        <section className="vt-card" aria-labelledby="gd-off-h">
          <div className="vt-card-head"><h2 id="gd-off-h">Keeps going off brand</h2><p>Across PRs and the live site</p></div>
          {data.offBrand.length ? (
            <ul className="gd-off">
              {data.offBrand.map((o) => (
                <li key={`${o.kind}${o.value}`}>
                  <div className="gd-off-top">
                    {o.kind === 'color' && /^#[0-9a-f]{6}$/i.test(o.value) ? <Swatch hex={o.value} /> : <span className="gd-kind">{o.kind}</span>}
                    <code>{o.value}</code>
                    {o.use ? <span className="gd-muted">use <code>{o.use.startsWith('--') ? `var(${o.use})` : o.use}</code></span> : null}
                    <span className="gd-count">{o.count}×</span>
                  </div>
                  <p className="gd-where">{[...o.files, ...o.pages].slice(0, 3).join(' · ')}</p>
                </li>
              ))}
            </ul>
          ) : <p className="gd-muted">Nothing yet. Off-brand values from PR checks and the live site show up here.</p>}
        </section>

        <section className="vt-card" aria-labelledby="gd-act-h">
          <div className="vt-card-head"><h2 id="gd-act-h">Recent PR checks</h2></div>
          {data.activity.length ? (
            <ul className="gd-activity">
              {data.activity.map((a) => (
                <li key={a.id}>
                  <span className={`gd-badge gd-badge-${a.kind === 'fix' ? 'fix' : a.conclusion || 'none'}`}>{a.kind === 'fix' ? 'Fixed' : CONCLUSION[a.conclusion] || 'Ran'}</span>
                  <span className="gd-act-main"><strong>{a.repo}</strong> #{a.pr_number}<span className="gd-muted">{a.kind === 'fix' ? ` ${a.fixable} values replaced in ${a.files} files` : ` ${a.errors} off-brand, ${a.warnings} near misses`}</span></span>
                  <span className="gd-act-side">{a.score != null ? <strong>{a.score}</strong> : null}<span className="gd-muted">{when(a.created_at)}</span></span>
                </li>
              ))}
            </ul>
          ) : <p className="gd-muted">Pull request checks appear here once the GitHub App is installed.</p>}
        </section>
      </div>
    </>
  );
}

export default function GuardView() {
  const wsId = useCurrentWorkspaceId();
  const path = wsId === undefined ? null : `/api/guard${wsId ? `?workspace=${encodeURIComponent(wsId)}` : ''}`;
  const { gate, status, data: live, error, code, refetch } = useVaultData(path);
  const [demo, setDemo] = useState(false);
  const [linkMsg, setLinkMsg] = useState(null);

  useEffect(() => {
    document.title = 'Brand Guard — designlang';
    try { if (new URLSearchParams(window.location.search).get('demo') === '1') setDemo(true); } catch { /* no URL */ }
  }, []);

  // Back from the GitHub App install: link the installation, then clean the URL.
  useEffect(() => {
    if (status !== 'ready') return;
    const q = new URLSearchParams(window.location.search);
    const installation = q.get('installation_id');
    const state = q.get('state');
    if (!installation || !state) return;
    let tries = 0;
    const link = async () => {
      const res = await vaultFetch('/api/guard/github/setup', { method: 'POST', body: JSON.stringify({ installation_id: Number(installation), state }) });
      if (!res.ok && res.body?.code === 'unknown_installation' && tries++ < 5) { setTimeout(link, 2000); return; }
      setLinkMsg(res.ok ? { ok: `Connected ${res.body.account} on GitHub. Pick which repos to guard below.` } : { error: res.body?.error, code: res.body?.code });
      window.history.replaceState(null, '', '/guard');
      if (res.ok) refetch();
    };
    link();
  }, [status]); // eslint-disable-line react-hooks/exhaustive-deps

  const data = demo ? DEMO_PAYLOAD : live;
  const canManage = !demo && ['admin', 'owner'].includes(data?.workspace?.role);
  const allDone = useMemo(() => data?.steps?.every((s) => s.done), [data]);
  const ws = data?.workspace?.id || null;
  const onSaved = () => refetch();

  return (
    <div className="gd-page">
      <div className="vt-head">
        <div>
          <p className="gd-eyebrow">Brand Guard</p>
          <h1 className="vt-title">Your AI can&apos;t go <strong>off-brand</strong></h1>
          <p className="vt-sub">One brand for the workspace, enforced in AI editors, on pull requests and on the live site.</p>
        </div>
        {data?.brand?.rules ? (
          <div className="gd-brandchip">
            <div className="gd-strip" aria-hidden>{data.brand.rules.palette.slice(0, 6).map((c, i) => <Swatch key={`${i}${c.hex}`} hex={c.hex} />)}</div>
            <span>{data.brand.rules.source.host || 'Brand'} &middot; {data.brand.strictness === 'block' ? 'blocking' : 'warning'}</span>
          </div>
        ) : null}
      </div>

      {demo ? (
        <p className="gd-demo-note" role="note">Example workspace with sample data. <button type="button" className="vt-link gd-linkbtn" onClick={() => { setDemo(false); window.history.replaceState(null, '', '/guard'); }}>Back</button></p>
      ) : null}

      {!demo && gate ? (
        <>
          {gate === 'signed-out' || gate === 'disabled' ? <Intro onDemo={() => setDemo(true)} /> : null}
          {gate !== 'disabled' ? <Gate gate={gate} what="Brand Guard" /> : null}
        </>
      ) : null}

      {!demo && !gate && status === 'loading' ? <div className="gd-bento" aria-hidden><div className="vt-skeleton" /><div className="vt-skeleton" /><div className="vt-skeleton" /></div> : null}
      {!demo && !gate && status === 'error' ? <ErrorNote error={error} code={code} /> : null}
      {linkMsg?.ok ? <p className="gd-ok" role="status">{linkMsg.ok}</p> : null}
      {linkMsg?.error ? <ErrorNote error={linkMsg.error} code={linkMsg.code} /> : null}

      {data ? (
        <div className="gd-stack">
          {!allDone ? (
            <section aria-labelledby="gd-setup-h">
              <div className="gd-section-head">
                <h2 id="gd-setup-h">Set up in three minutes</h2>
                <span className="gd-progress">{data.steps.filter((s) => s.done).length} of {data.steps.length} done</span>
              </div>
              <Setup data={data} ws={ws} canManage={canManage} onSaved={onSaved} />
            </section>
          ) : null}

          <Dashboard data={data} />

          {data.brand?.rules ? <RulesEditor key={data.brand.updatedAt || 'demo'} rules={data.brand.rules} ws={ws} canManage={canManage} demo={!!data.demo} onSaved={onSaved} /> : null}

          {allDone ? (
            <details className="gd-connected vt-card">
              <summary><h2>Connected editors and repos</h2></summary>
              <Setup data={data} ws={ws} canManage={canManage} onSaved={onSaved} />
            </details>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
