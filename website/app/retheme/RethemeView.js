'use client';

// /retheme: put your real app in another site's design. Four steps on one
// page (source, repo, options with a live preview, run), then a result card
// with the draft pull request and before and after renders.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { apiFetch, paywallFrom } from '../../lib/api.js';
import { readJsonEvents } from '../../lib/assistant/sse.js';
import { ErrorNote, Gate, vaultFetch, useVaultData } from '../projects/vault-ui';
import { prErrorText, looksLikeRepo } from '../../lib/debt/view.js';
import { MODE_LABEL, looksLikeUrl, previewStyle, safeFontCss, scoreTone, stageText } from '../../lib/retheme/view.js';
import './retheme.css';

function useQueryParam(name) {
  const [value, setValue] = useState(undefined);
  useEffect(() => { setValue(new URLSearchParams(window.location.search).get(name) || ''); }, [name]);
  return value;
}

const OPTION_TEXT = {
  fonts: ['Fonts', 'Switch to the site\'s font, or the closest free one'],
  components: ['Component shapes', 'Pill buttons, field and card radius, where shadcn files are found'],
  darkMode: ['Dark mode', 'Rewrite the .dark theme too'],
  cleanup: ['Hardcoded colours', 'An extra commit that swaps literal colours for your tokens'],
};

// ---- the live preview ------------------------------------------------------------

function Preview({ preview, dark }) {
  const values = dark ? preview.dark : preview.root;
  const font = preview.fonts?.sans?.family || null;
  const css = safeFontCss(preview.fonts?.sans?.cssUrl);
  return (
    <div className="rt-preview" style={previewStyle(values, { radius: preview.radius, font })} aria-label={`Preview of ${preview.host}'s design on sample components`}>
      {css && <link rel="stylesheet" href={css} />}
      <div className="rt-pv-nav"><strong>Acme</strong><span>Projects</span><span>Pricing</span><button type="button" className="rt-pv-btn rt-pv-sm" tabIndex={-1}>New project</button></div>
      <div className="rt-pv-body">
        <span className="rt-pv-badge rt-pv-badge-primary">Preview</span>
        <h3>Projects</h3>
        <p className="rt-pv-muted">Everything your team is shipping this quarter.</p>
        <div className="rt-pv-row">
          <span className="rt-pv-input">Search projects</span>
          <button type="button" className="rt-pv-btn rt-pv-outline" tabIndex={-1}>Filter</button>
          <button type="button" className="rt-pv-btn" tabIndex={-1}>Create</button>
        </div>
        <div className="rt-pv-cards">
          {[['Website redesign', 'In progress'], ['Billing migration', 'Planned']].map(([t, s]) => (
            <div key={t} className="rt-pv-card"><strong>{t}</strong><span className="rt-pv-muted">Updated today</span><span className="rt-pv-badge">{s}</span></div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Swatches({ values }) {
  const keys = ['background', 'foreground', 'primary', 'secondary', 'muted-foreground', 'border', 'destructive'];
  return (
    <ul className="rt-swatches" aria-label="New theme colours">
      {keys.filter((k) => values?.[k]).map((k) => (
        <li key={k}><i style={{ background: values[k] }} /><span>{k}</span><code>{values[k]}</code></li>
      ))}
    </ul>
  );
}

// ---- result ---------------------------------------------------------------------

function Score({ label, value }) {
  return <span className={`rt-score rt-tone-${scoreTone(value)}`}><strong>{value ?? 'n/a'}</strong><span>{label}</span></span>;
}

function Result({ done }) {
  const routes = done.result?.routes || [];
  return (
    <section className="vt-card vt-tone-lime rt-result" aria-labelledby="rt-result-h">
      <div className="rt-result-head">
        <div>
          <h2 id="rt-result-h">Draft pull request #{done.pr.number} is open</h2>
          <p>On <code>{done.pr.branch}</code>. Nothing was merged. Review it on GitHub, then merge or close it.</p>
        </div>
        <a className="vt-btn vt-btn-navy" href={done.pr.url} target="_blank" rel="noreferrer">Open on GitHub</a>
      </div>
      <div className="rt-scores">
        <Score label="brand match before" value={done.brand.before} />
        <Score label="brand match after" value={done.brand.after} />
        <span className="rt-mode">Checked with {MODE_LABEL[done.verifyMode] || done.verifyMode}{done.result?.verify?.reason ? `: ${done.result.verify.reason}` : ''}.</span>
      </div>
      <div className="rt-shots">
        {routes.map((r) => {
          const m = done.media?.[r.route];
          return (
            <figure key={r.route} className="rt-shot">
              <figcaption><strong>{r.route}</strong> <span>{r.before.score ?? 'n/a'} to {r.after.score ?? 'n/a'}</span></figcaption>
              {m && (
                <div className="rt-pair">
                  <img src={m.before} alt={`${r.route} before`} loading="lazy" />
                  <img src={m.after} alt={`${r.route} after`} loading="lazy" />
                </div>
              )}
              <p className="vt-meta">Palette {r.after.palette ?? 'n/a'}, type {r.after.type ?? 'n/a'}, shape {r.after.shape ?? 'n/a'}</p>
            </figure>
          );
        })}
      </div>
      <ul className="rt-commits">
        {(done.result?.commits || []).map((c) => <li key={c.key}><strong>{c.title}</strong> <span className="vt-meta">{c.files.length} file{c.files.length === 1 ? '' : 's'}</span></li>)}
      </ul>
      {(done.result?.skipped?.length > 0 || done.result?.notes?.length > 0) && (
        <details className="rt-skipped"><summary>What was left alone</summary>
          <ul>{[...done.result.notes, ...done.result.skipped.map((s) => `${s.path ? `${s.path} ${s.what}: ` : ''}${s.why}`)].slice(0, 12).map((t) => <li key={t}>{t}</li>)}</ul>
        </details>
      )}
    </section>
  );
}

// ---- page -----------------------------------------------------------------------

export default function RethemeView() {
  const projectParam = useQueryParam('project');
  const [project, setProject] = useState('');
  const [mode, setMode] = useState('');
  useEffect(() => { if (projectParam) setProject(projectParam); }, [projectParam]);
  const path = projectParam === undefined ? null : `/api/retheme${project ? `?project=${encodeURIComponent(project)}${mode ? `&mode=${mode}` : ''}` : ''}`;
  const { gate, status, data, error, code, refetch } = useVaultData(path);

  const [url, setUrl] = useState('');
  const [reading, setReading] = useState(false);
  const [readError, setReadError] = useState(null);
  const [conn, setConn] = useState('');
  const [repo, setRepo] = useState('');
  const [token, setToken] = useState('');
  const [connecting, setConnecting] = useState(false);
  const [connError, setConnError] = useState(null);
  const [opts, setOpts] = useState({ fonts: true, components: true, darkMode: true, cleanup: false });
  const [dark, setDark] = useState(false);
  const [lines, setLines] = useState([]);
  const [running, setRunning] = useState(false);
  const [runError, setRunError] = useState(null);
  const [done, setDone] = useState(null);
  const busy = useRef(false);

  const conns = data?.connections || [];
  useEffect(() => { if (!conn && conns[0]) setConn(conns[0].id); }, [conn, conns]);
  const preview = data?.preview || null;
  const allowance = data?.allowance || null;
  const effectiveMode = mode || preview?.mode || 'both';

  // A new site: start a project, then read it once (1 credit, saved to the Vault).
  async function readSite(e) {
    e.preventDefault();
    if (!looksLikeUrl(url)) { setReadError({ error: 'Enter a site address, like linear.app.' }); return; }
    setReading(true); setReadError(null);
    const root = /^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`;
    const p = await vaultFetch('/api/vault/projects', { method: 'POST', body: JSON.stringify({ root_url: root }) });
    if (!p.ok) { setReading(false); setReadError({ error: p.body?.error, code: p.body?.code }); return; }
    const id = p.body?.project?.id || p.body?.id;
    const r = await vaultFetch(`/api/vault/projects/${encodeURIComponent(id)}/rerun`, { method: 'POST', body: JSON.stringify({}) });
    setReading(false);
    if (!r.ok) { setReadError({ error: r.body?.error, code: r.body?.code }); return; }
    setProject(id);
    window.history.replaceState(null, '', `/retheme?project=${encodeURIComponent(id)}`);
  }

  async function connect(e) {
    e.preventDefault();
    setConnecting(true); setConnError(null);
    const res = await vaultFetch('/api/debt/connections', { method: 'POST', body: JSON.stringify({ repo, token }) });
    setToken('');
    setConnecting(false);
    if (!res.ok) { setConnError({ error: prErrorText(res.body?.code, res.body?.error), code: res.body?.code }); return; }
    setRepo('');
    await refetch();
  }

  const run = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setRunning(true); setRunError(null); setDone(null); setLines([]);
    try {
      const res = await apiFetch('/api/retheme', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ project, connection_id: conn, options: { ...opts, mode: mode || null } }) });
      if (!res.ok || !res.body) {
        const paywall = await paywallFrom(res);
        const body = paywall || (await res.json().catch(() => null));
        setRunError({ error: body?.error || 'Could not start the re-theme.', code: body?.code });
        return;
      }
      for await (const ev of readJsonEvents(res.body)) {
        const line = stageText(ev);
        if (line) setLines((l) => [...l, { text: line, stage: ev.type === 'stage' }]);
        if (ev.type === 'done') setDone(ev);
        if (ev.type === 'error') setRunError({ error: ev.error, code: ev.code });
      }
      await refetch();
    } catch {
      setRunError({ error: 'The connection dropped. If a pull request was opened it shows under Your re-themes; if not, the run does not count.' });
    } finally {
      busy.current = false;
      setRunning(false);
    }
  }, [project, conn, opts, mode, refetch]);

  const chosenProject = useMemo(() => (data?.projects || []).find((p) => p.id === project), [data, project]);
  if (gate) return <div className="rt-page"><Gate gate={gate} what="re-themes" /></div>;

  const canRun = !!(preview && conn && allowance?.left > 0 && !running);
  const host = preview?.host || data?.source?.host || chosenProject?.host || 'a site';

  return (
    <div className="rt-page">
      <header className="rt-hero vt-card vt-tone-purple">
        <p className="rt-eyebrow">Re-theme</p>
        <h1>Your app, in <em>{preview ? host : 'any site'}</em>&apos;s design.</h1>
        <p>Pick a site and a repo. designlang rewrites your theme files to match it, renders before and after, and opens a draft pull request. You review it; nothing is merged for you.</p>
        <p className="rt-cli">Free and local: <code>npx designlang retheme linear.app --dir .</code></p>
      </header>

      {status === 'error' && <ErrorNote error={error} code={code} />}

      <div className="rt-bento">
        <section className="vt-card rt-step" aria-labelledby="rt-s1">
          <span className="rt-num">1</span>
          <h2 id="rt-s1">Pick a source</h2>
          <label className="vt-field">A saved project
            <select className="vt-input" value={project} onChange={(e) => { setProject(e.target.value); setMode(''); setDone(null); }}>
              <option value="">Choose a project</option>
              {(data?.projects || []).map((p) => <option key={p.id} value={p.id}>{p.host}</option>)}
            </select>
          </label>
          <form className="rt-inline" onSubmit={readSite}>
            <label className="vt-field">Or a new site
              <input className="vt-input" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="linear.app" inputMode="url" autoComplete="off" />
            </label>
            <button type="submit" className="vt-btn vt-btn-quiet vt-btn-sm" disabled={reading}>{reading ? 'Reading…' : 'Read site'}</button>
          </form>
          <p className="vt-meta">Reading a new site uses 1 credit and saves it to your Vault.</p>
          {readError && <ErrorNote error={readError.error} code={readError.code} />}
          {data?.source && !data.source.hasSnapshot && <p className="vt-note">This project has no snapshot yet. Read the site first.</p>}
        </section>

        <section className="vt-card rt-step" aria-labelledby="rt-s2">
          <span className="rt-num">2</span>
          <h2 id="rt-s2">Connect the repo</h2>
          {conns.length > 0 && (
            <label className="vt-field">Repository
              <select className="vt-input" value={conn} onChange={(e) => setConn(e.target.value)}>
                {conns.map((c) => <option key={c.id} value={c.id}>{c.repo} (token …{c.token_hint})</option>)}
              </select>
            </label>
          )}
          {data && !data.available?.repos && <p className="vt-note">Repo connections are not turned on for this server yet.</p>}
          <details open={conns.length === 0}>
            <summary className="vt-link">{conns.length ? 'Connect another repo' : 'Connect a repo'}</summary>
            <form className="rt-connect" onSubmit={connect}>
              <label className="vt-field">owner/name<input className="vt-input" value={repo} onChange={(e) => setRepo(e.target.value)} placeholder="acme/dashboard" autoComplete="off" /></label>
              <label className="vt-field">Fine-grained token<input className="vt-input" type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder="github_pat_…" autoComplete="off" /></label>
              <p className="vt-meta">Limit it to this one repository with Contents and Pull requests set to read and write. It is stored encrypted and only used to open draft pull requests on designlang/ branches.</p>
              <button type="submit" className="vt-btn vt-btn-sm" disabled={connecting || !looksLikeRepo(repo) || !token}>{connecting ? 'Checking…' : 'Connect'}</button>
            </form>
          </details>
          {connError && <ErrorNote error={connError.error} code={connError.code} />}
        </section>

        <section className="vt-card rt-step rt-options" aria-labelledby="rt-s3">
          <span className="rt-num">3</span>
          <h2 id="rt-s3">Choose what changes</h2>
          {preview?.siteDark && (
            <fieldset className="rt-seg">
              <legend>{host} is a dark site</legend>
              <label><input type="radio" name="mode" checked={effectiveMode === 'site'} onChange={() => setMode('site')} /> Dark by default, like the site</label>
              <label><input type="radio" name="mode" checked={effectiveMode === 'both'} onChange={() => setMode('both')} /> Light by default, the site&apos;s look in dark mode</label>
            </fieldset>
          )}
          <div className="rt-toggles">
            {Object.entries(OPTION_TEXT).map(([k, [label, help]]) => (
              <label key={k} className="rt-toggle">
                <input type="checkbox" checked={opts[k]} onChange={(e) => setOpts((o) => ({ ...o, [k]: e.target.checked }))} />
                <span><strong>{label}</strong><span className="vt-meta">{help}</span></span>
              </label>
            ))}
          </div>
        </section>

        <section className="vt-card rt-step rt-preview-card" aria-labelledby="rt-s4">
          <div className="rt-preview-head">
            <h2 id="rt-s4">Preview</h2>
            {preview && preview.root?.background !== preview.dark?.background && <button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" onClick={() => setDark((d) => !d)} aria-pressed={dark}>{dark ? 'Show light' : 'Show dark'}</button>}
          </div>
          {preview ? (
            <>
              <Preview preview={preview} dark={dark} />
              <Swatches values={dark ? preview.dark : preview.root} />
              <p className="vt-meta">Radius {preview.radius}px: {preview.radiusWhy}. Font: {preview.fonts?.sans ? (preview.fonts.sans.same ? `${preview.fonts.sans.family}, free, as on the site` : `${preview.fonts.sans.family} instead of ${preview.fonts.sans.source}, which is not free`) : 'kept'}. Contrast: {preview.contrast?.light?.pass}/{preview.contrast?.light?.total} light and {preview.contrast?.dark?.pass}/{preview.contrast?.dark?.total} dark pairs pass.</p>
            </>
          ) : <p className="vt-note">Pick a source to see your components in its design.</p>}
        </section>
      </div>

      <section className="vt-card vt-tone-navy rt-run" aria-labelledby="rt-run-h">
        <div>
          <h2 id="rt-run-h">Open the draft pull request</h2>
          <p>{allowance ? allowance.text : 'Pick a source to see your allowance'}. Only runs that open a pull request count; a run that fails does not.</p>
        </div>
        <button type="button" className="vt-btn rt-go" onClick={run} disabled={!canRun}>{running ? 'Working…' : 'Re-theme my repo'}</button>
        {(lines.length > 0 || running) && (
          <ol className="rt-progress" aria-live="polite">
            {lines.map((l, i) => <li key={i} className={l.stage ? 'rt-stage' : ''}>{l.text}</li>)}
          </ol>
        )}
        {runError && <p className="rt-run-error" role="alert">{runError.error}</p>}
      </section>

      {done && <Result done={done} />}

      {data?.jobs?.length > 0 && (
        <section className="vt-card" aria-labelledby="rt-jobs-h">
          <div className="vt-card-head"><h2 id="rt-jobs-h">Your re-themes</h2></div>
          <ul className="rt-jobs">
            {data.jobs.map((j) => (
              <li key={j.id}>
                <span><strong>{j.source_host}</strong> into <code>{j.repo}</code></span>
                <span className={`vt-chip ${j.status === 'failed' ? 'vt-chip-kind' : 'vt-chip-pin'}`}>{j.status === 'failed' ? 'did not count' : j.status}</span>
                {j.brand_score != null && <span className="vt-meta">brand match {j.brand_score}</span>}
                {j.pr_url && <a className="vt-link" href={j.pr_url} target="_blank" rel="noreferrer">PR #{j.pr_number}</a>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
