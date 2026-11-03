'use client';

// The four setup steps: choose the brand, connect an AI editor, guard pull
// requests, watch the live site. Each works on its own, in any order, and a
// done step collapses to one line.

import { useEffect, useState } from 'react';
import { vaultFetch, ErrorNote } from '../projects/vault-ui';
import { apiFetch } from '../../lib/api.js';
import { editorSetups, EDITORS, actionWorkflow } from '../../lib/guard/editors.js';
import { AGENT_FILES } from '../../lib/guard/agent-files.js';
import { CodeBlock, Step, Swatch, when } from './parts';

const qs = (ws) => (ws ? `?workspace=${encodeURIComponent(ws)}` : '');

function BrandStep({ data, ws, canManage, onSaved }) {
  const brand = data.brand;
  const [open, setOpen] = useState(!brand);
  const [project, setProject] = useState(brand?.projectId || data.projects[0]?.id || '');
  const [snaps, setSnaps] = useState(brand?.projectId === project ? data.snapshots : []);
  const [systems, setSystems] = useState(brand?.projectId === project ? data.systems : []);
  const [snapshot, setSnapshot] = useState(brand?.snapshotId || '');
  const [system, setSystem] = useState(brand?.systemId || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!project || data.demo || (brand?.projectId === project && snaps.length)) return;
    let live = true;
    (async () => {
      const [s, t] = await Promise.all([
        vaultFetch(`/api/vault/projects/${encodeURIComponent(project)}`),
        vaultFetch(`/api/vault/systems?project=${encodeURIComponent(project)}`),
      ]);
      if (!live) return;
      setSnaps(s.ok ? (s.body?.timeline || []).slice(0, 20) : []);
      setSystems(t.ok ? t.body?.systems || [] : []);
      setSnapshot('');
      setSystem('');
    })();
    return () => { live = false; };
  }, [project]); // eslint-disable-line react-hooks/exhaustive-deps

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await vaultFetch('/api/guard/brand', { method: 'PUT', body: JSON.stringify({ workspace: ws, project, snapshot: snapshot || null, system: system || null }) });
    setBusy(false);
    if (!res.ok) { setError(res.body); return; }
    setOpen(false);
    onSaved();
  }

  const rules = brand?.rules;
  return (
    <Step n={1} id="brand" done={!!rules} title="Choose the brand">
      {rules && !open ? (
        <div className="gd-done-row">
          <div className="gd-strip" aria-label="Brand palette">{rules.palette.slice(0, 12).map((c, i) => <Swatch key={`${i}${c.hex}`} hex={c.hex} label={c.role} />)}</div>
          <p className="gd-muted">{rules.source.host || 'Your brand'} &middot; {brand.counts.colors} colours, {brand.counts.fonts} fonts, {brand.counts.spacing} spacing steps{rules.source.tuned ? ' &middot; tuned token system' : ''}</p>
          {canManage && !data.demo ? <button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" onClick={() => setOpen(true)}>Change</button> : null}
        </div>
      ) : data.projects.length === 0 ? (
        <div className="gd-body">
          <p>Your brand comes from a saved snapshot of your site. Read your site once and save it to a project, then pick it here.</p>
          <a className="vt-btn vt-btn-sm" href="/">Read your site (1 credit)</a>
        </div>
      ) : (
        <form className="gd-body gd-form" onSubmit={save}>
          <p>Pick the project that holds your site. Brand Guard writes the rules from its snapshot; a tuned token system adds clean variable names such as <code>--primary</code>.</p>
          <label className="gd-field"><span>Project</span>
            <select className="vt-input" value={project} onChange={(e) => setProject(e.target.value)} disabled={!canManage}>
              {data.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
          <label className="gd-field"><span>Snapshot</span>
            <select className="vt-input" value={snapshot} onChange={(e) => setSnapshot(e.target.value)} disabled={!canManage}>
              <option value="">Latest</option>
              {snaps.map((s) => <option key={s.id} value={s.id}>{s.label || when(s.created_at)}</option>)}
            </select>
          </label>
          <label className="gd-field"><span>Token system (optional)</span>
            <select className="vt-input" value={system} onChange={(e) => setSystem(e.target.value)} disabled={!canManage}>
              <option value="">None, use the measured values</option>
              {systems.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
          <div className="gd-actions">
            <button type="submit" className="vt-btn vt-btn-navy" disabled={busy || !canManage || !project}>{busy ? 'Writing the rules…' : rules ? 'Use this and regenerate' : 'Use as our brand'}</button>
            {rules ? <button type="button" className="vt-btn vt-btn-quiet" onClick={() => setOpen(false)}>Cancel</button> : null}
          </div>
          {!canManage ? <p className="gd-muted">Only admins and owners can choose the brand.</p> : null}
          <ErrorNote error={error?.error} code={error?.code} />
        </form>
      )}
    </Step>
  );
}

async function download(ws, kind) {
  const res = await apiFetch(`/api/guard/agent-file?kind=${kind}${ws ? `&workspace=${encodeURIComponent(ws)}` : ''}`);
  if (!res.ok) return;
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement('a');
  a.href = url;
  a.download = AGENT_FILES[kind].filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function EditorStep({ data, ws, canManage, onSaved }) {
  const [editor, setEditor] = useState('cursor');
  const [token, setToken] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const ready = !!data.brand?.rules;
  const setups = editorSetups(data.siteUrl, token);
  const s = setups[editor];

  async function mint() {
    setBusy(true);
    setError(null);
    const res = await vaultFetch('/api/context/keys', { method: 'POST', body: JSON.stringify({ project: data.brand.projectId, label: `Brand Guard ${setups[editor].name}` }) });
    setBusy(false);
    if (!res.ok) { setError(res.body); return; }
    setToken(res.body.token);
    onSaved({ quiet: true });
  }

  return (
    <Step n={2} id="editor" done={data.keys.length > 0} title="Connect your AI editor">
      <div className="gd-body">
        <p>One key, one paste. Your editor&apos;s agent gets <code>get_brand</code>, <code>get_tokens</code>, <code>check_snippet</code>, <code>suggest_component</code> and <code>get_rules</code>, and answers stay small so it only pulls what it needs.</p>
        <div className="gd-tabs" role="tablist" aria-label="Editor">
          {EDITORS.map((k) => (
            <button key={k} type="button" role="tab" aria-selected={editor === k} className="gd-tab" onClick={() => setEditor(k)}>{setups[k].name}</button>
          ))}
        </div>
        <div role="tabpanel" className="gd-panel">
          {!token ? (
            <div className="gd-mint">
              <button type="button" className="vt-btn vt-btn-navy vt-btn-sm" onClick={mint} disabled={busy || !ready || !canManage || data.demo}>{busy ? 'Creating…' : 'Create a key for this editor'}</button>
              <span className="gd-muted">{!ready ? 'Choose the brand first.' : data.demo ? 'Sign in to create a key.' : !canManage ? 'An admin creates keys.' : 'Shown once. The config below fills in with it.'}</span>
            </div>
          ) : <p className="gd-key-note" role="status">Key created. Copy it now: it is not shown again.</p>}
          <CodeBlock text={s.text} file={s.file} copyLabel={token ? 'Copy with key' : 'Copy'} />
          <p className="gd-muted">{s.hint}</p>
          <ErrorNote error={error?.error} code={error?.code} />
        </div>
        <div className="gd-files">
          <span className="gd-label">Or drop the rules into the repo:</span>
          {Object.entries(AGENT_FILES).map(([k, f]) => (
            <button key={k} type="button" className="vt-btn vt-btn-quiet vt-btn-sm" disabled={!ready || data.demo} onClick={() => download(ws, k)}>{f.path || f.filename}</button>
          ))}
        </div>
        {data.keys.length ? (
          <ul className="gd-list" aria-label="Connected keys">
            {data.keys.map((k) => <li key={k.id}><strong>{k.label}</strong> <code>{k.key_prefix}…</code> <span className="gd-muted">{k.last_used_at ? `used ${when(k.last_used_at)}` : 'not used yet'}</span></li>)}
          </ul>
        ) : null}
      </div>
    </Step>
  );
}

function GithubStep({ data, ws, canManage, onSaved }) {
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const strictness = data.brand?.strictness || 'warn';

  async function install() {
    setBusy(true);
    const res = await vaultFetch(`/api/guard/github/install${qs(ws)}`);
    setBusy(false);
    if (res.ok && res.body?.url?.startsWith('https://github.com/')) window.location.href = res.body.url;
    else setError(res.body);
  }
  async function patch(path, body) {
    const res = await vaultFetch(path, { method: path.endsWith('repos') ? 'PATCH' : 'PUT', body: JSON.stringify({ workspace: ws, ...body }) });
    if (!res.ok) setError(res.body); else onSaved({ quiet: true });
  }

  return (
    <Step n={3} id="github" done={data.repos.some((r) => r.enabled)} title="Guard pull requests">
      <div className="gd-body">
        <p>Every pull request gets a check: off-brand values are annotated on the line, the PR gets a brand score, and <strong>Fix with designlang</strong> pushes one commit that swaps them for tokens. Only the changed lines, only the PR branch.</p>
        <div className="gd-seg" role="radiogroup" aria-label="Strictness">
          {[['warn', 'Warn', 'Findings never fail the check'], ['block', 'Block', 'Off-brand values fail the check']].map(([k, label, hint]) => (
            <button key={k} type="button" role="radio" aria-checked={strictness === k} className="gd-seg-btn" disabled={!canManage || data.demo || !data.brand}
              onClick={() => patch('/api/guard/rules', { strictness: k })}>
              <strong>{label}</strong><span>{hint}</span>
            </button>
          ))}
        </div>
        {data.github.configured ? (
          <div className="gd-actions">
            <button type="button" className="vt-btn vt-btn-navy vt-btn-sm" onClick={install} disabled={busy || !canManage || data.demo}>{data.installations.length ? 'Add or remove repositories' : 'Install the GitHub App'}</button>
            <span className="gd-muted">Asks for checks (write), contents (read and write, for the fix commit), pull requests (read). Pick the repos on GitHub.</span>
          </div>
        ) : (
          <div className="gd-fallback">
            <p className="gd-muted">The GitHub App is not set up on this server yet. Until it is, run the same check as a workflow (annotations, no Fix button). Add your key as the <code>DESIGNLANG_KEY</code> secret.</p>
            <CodeBlock text={actionWorkflow(data.siteUrl)} file=".github/workflows/brand-guard.yml" />
          </div>
        )}
        {data.repos.length ? (
          <ul className="gd-list gd-repos" aria-label="Connected repositories">
            {data.repos.map((r) => (
              <li key={r.id}>
                <label className="gd-toggle">
                  <input type="checkbox" checked={r.enabled} disabled={!canManage || data.demo} onChange={(e) => patch('/api/guard/repos', { id: r.id, enabled: e.target.checked })} />
                  <span>{r.full_name}</span>
                </label>
                <select className="vt-input gd-mini" aria-label={`Strictness for ${r.full_name}`} value={r.strictness || ''} disabled={!canManage || data.demo}
                  onChange={(e) => patch('/api/guard/repos', { id: r.id, strictness: e.target.value || null })}>
                  <option value="">Workspace setting</option>
                  <option value="warn">Warn</option>
                  <option value="block">Block</option>
                </select>
              </li>
            ))}
          </ul>
        ) : null}
        {data.repos.some((r) => r.enabled) ? <Recheck data={data} ws={ws} onError={setError} /> : null}
        <p className="gd-muted">{data.usage.line}</p>
        <ErrorNote error={error?.error} code={error?.code} />
      </div>
    </Step>
  );
}

function Recheck({ data, ws, onError }) {
  const enabled = data.repos.filter((r) => r.enabled);
  const [repo, setRepo] = useState(enabled[0]?.id || '');
  const [pr, setPr] = useState('');
  const [msg, setMsg] = useState(null);
  async function run(e) {
    e.preventDefault();
    setMsg(null);
    const res = await vaultFetch('/api/guard/check', { method: 'POST', body: JSON.stringify({ workspace: ws, repo_id: repo, pr: Number(pr) }) });
    if (res.ok) setMsg('Queued. The check appears on the pull request in a few seconds.');
    else onError(res.body);
  }
  return (
    <form className="gd-inline" onSubmit={run} aria-label="Check a pull request now">
      <select className="vt-input gd-mini" aria-label="Repository" value={repo} onChange={(e) => setRepo(e.target.value)} disabled={data.demo}>
        {enabled.map((r) => <option key={r.id} value={r.id}>{r.full_name}</option>)}
      </select>
      <input className="vt-input gd-mini gd-pr" inputMode="numeric" aria-label="Pull request number" placeholder="PR #" value={pr} onChange={(e) => setPr(e.target.value.replace(/[^0-9]/g, ''))} />
      <button type="submit" className="vt-btn vt-btn-quiet vt-btn-sm" disabled={!pr || data.demo}>Check now</button>
      {msg ? <span className="gd-muted" role="status">{msg}</span> : null}
    </form>
  );
}

function SiteStep({ data, ws, canManage, onSaved }) {
  const b = data.brand;
  const [threshold, setThreshold] = useState(b?.alertThreshold ?? 80);
  const [error, setError] = useState(null);
  const done = data.steps.find((s) => s.id === 'site')?.done;
  async function save(body) {
    const res = await vaultFetch('/api/guard/rules', { method: 'PUT', body: JSON.stringify({ workspace: ws, ...body }) });
    if (!res.ok) setError(res.body); else onSaved({ quiet: true });
  }
  return (
    <Step n={4} id="site" done={done} title="Watch the live site">
      <div className="gd-body">
        <p>A monitor on the brand&apos;s project reads the live site on a schedule. Each reading is scored against the brand, and you hear about it when the score drops below your line.</p>
        {!done && b?.projectId ? <a className="vt-btn vt-btn-sm" href={`/projects/view?id=${encodeURIComponent(b.projectId)}#monitors`}>Add a monitor</a> : null}
        <div className="gd-alerts">
          <label className="gd-field gd-range"><span>Alert below <strong>{threshold}</strong></span>
            <input type="range" min="50" max="100" step="1" value={threshold} disabled={!canManage || !b || data.demo}
              onChange={(e) => setThreshold(Number(e.target.value))} onPointerUp={() => save({ alertThreshold: threshold })} onKeyUp={() => save({ alertThreshold: threshold })} />
          </label>
          <label className="gd-toggle"><input type="checkbox" checked={!!b?.alertSlack} disabled={!canManage || !b || data.demo} onChange={(e) => save({ alertSlack: e.target.checked })} /><span>Slack (<a className="vt-link" href="/integrations">connect</a>)</span></label>
          <label className="gd-toggle"><input type="checkbox" checked={!!b?.alertEmail} disabled={!canManage || !b || data.demo} onChange={(e) => save({ alertEmail: e.target.checked })} /><span>Email</span></label>
        </div>
        <ErrorNote error={error?.error} code={error?.code} />
      </div>
    </Step>
  );
}

export default function Setup(props) {
  return (
    <div className="gd-steps">
      <BrandStep {...props} />
      <EditorStep {...props} />
      <GithubStep {...props} />
      <SiteStep {...props} />
    </div>
  );
}
