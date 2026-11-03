'use client';

import { useEffect, useMemo, useState } from 'react';
import { ErrorNote, Gate, Swatch, vaultFetch, useVaultData } from '../vault-ui';
import useCopy from '../../components/share/useCopy';
import { buildSystem, normalizeParams } from '../../../../src/rebuild/system.js';
import { diffSystemAgainstSnapshot } from '../../../../src/rebuild/diff.js';
import { formatWhen } from '../../../lib/vault/view.js';
import {
  CONTROLS, EXPORT_FORMATS, RAMP_GROUPS, controlValue, failingCount, fileName, matrixRows, paramsChanged, previewVars, stepsOf,
} from '../../../lib/systems/view.js';
import '../../dashboard/dashboard.css';
import './system.css';

function useQueryParam(name) {
  const [value, setValue] = useState(undefined);
  useEffect(() => { setValue(new URLSearchParams(window.location.search).get(name) || ''); }, [name]);
  return value;
}

function ProNote({ message }) {
  return (
    <div className="vt-empty vt-tone-purple">
      <h2>Token systems are part of Pro</h2>
      <p>{message || 'Tune a system with a live preview, save it, and diff it against the live site.'} The same rebuild runs free in the CLI: <code>npx designlang rebuild &lt;url&gt;</code>.</p>
      <a className="vt-btn vt-btn-navy" href="/pricing">See plans</a>
    </div>
  );
}

// ---- build a new system (?project=) -----------------------------------------

function NewSystem({ projectId }) {
  const { gate, status, data, error, code } = useVaultData(`/api/vault/systems?project=${encodeURIComponent(projectId)}`);
  const [name, setName] = useState('Brand system');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);

  const create = async () => {
    setBusy(true); setErr(null);
    const res = await vaultFetch('/api/vault/systems', { method: 'POST', body: JSON.stringify({ project_id: projectId, name }) });
    if (res.ok) { window.location.href = `/projects/system?id=${encodeURIComponent(res.body.system.id)}`; return; }
    setBusy(false);
    setErr(res.body || { error: 'Could not build the system.' });
  };

  return (
    <>
      <a href={`/projects/view?id=${encodeURIComponent(projectId)}`} className="vt-crumb">&larr; Back to the project</a>
      <div className="vt-head"><div><h1 className="vt-title">Token <strong>system</strong></h1><p className="vt-sub">Primitives, semantic tokens and components, with a dark mode that passes WCAG AA.</p></div></div>
      <Gate gate={gate} what="your token systems" />
      {!gate && status === 'error' && <ErrorNote error={error} code={code} />}
      {data && !data.allowed && <ProNote />}
      {data?.allowed && (
        <div className="db-bento">
          <section className="vt-card vt-tone-lime db-span-6" aria-labelledby="sy-new">
            <div className="vt-card-head"><h2 id="sy-new" style={{ color: 'var(--navy)' }}>Build from the latest snapshot</h2></div>
            <label className="vt-field">Name
              <input className="vt-input" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
            </label>
            <div className="db-foot">
              <button type="button" className="vt-btn vt-btn-navy" onClick={create} disabled={busy || !name.trim()}>{busy ? 'Building…' : 'Build system'}</button>
            </div>
            {err && (err.code === 'pro_required'
              ? <ProNote message={err.error} />
              : <p className="vt-error" role="alert">{err.error}</p>)}
          </section>
          <section className="vt-card db-span-6" aria-labelledby="sy-saved">
            <div className="vt-card-head"><h2 id="sy-saved">Saved systems</h2><p>{data.systems.length}</p></div>
            {data.systems.length === 0 && <p className="vt-note">None yet.</p>}
            <ul className="sy-list">
              {data.systems.map((s) => (
                <li key={s.id}>
                  <a className="vt-link" href={`/projects/system?id=${encodeURIComponent(s.id)}`}>{s.name}</a>
                  <span className="vt-meta">{s.summary?.allPass ? 'All pairs pass' : 'Some pairs fail'} &middot; {formatWhen(s.updated_at)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </>
  );
}

// ---- pieces -----------------------------------------------------------------

function Controls({ params, base, onChange, onReset, dirty }) {
  return (
    <section className="vt-card vt-tone-lime" aria-labelledby="sy-ctl">
      <div className="vt-card-head"><h2 id="sy-ctl" style={{ color: 'var(--navy)' }}>Tune</h2><p style={{ color: 'var(--navy)', opacity: 0.8 }}>Everything below updates as you drag.</p></div>
      <div className="sy-controls">
        {CONTROLS.map((c) => {
          const value = controlValue(params, base, c.key);
          const id = `sy-c-${c.key}`;
          return (
            <div key={c.key} className="sy-control">
              <label htmlFor={id}>{c.label} <output htmlFor={id}>{Number(value).toFixed(c.step < 1 ? (c.step < 0.1 ? 2 : 1) : 0)}{c.unit}</output></label>
              <input id={id} type="range" min={c.min} max={c.max} step={c.step} value={value} aria-describedby={`${id}-h`}
                onChange={(e) => onChange(c.key, Number(e.target.value))} />
              <small id={`${id}-h`}>{c.help}</small>
            </div>
          );
        })}
        <div className="sy-control">
          <label htmlFor="sy-c-brand">Brand colour</label>
          <div className="sy-brandrow">
            <input id="sy-c-brand" type="color" value={params.brand || base.resolved.light.primary} onChange={(e) => onChange('brand', e.target.value)} />
            <code>{params.brand || 'from the site'}</code>
            {params.brand && <button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" onClick={() => onChange('brand', null)}>Use the site&apos;s</button>}
          </div>
        </div>
      </div>
      <div className="db-foot">
        <button type="button" className="vt-btn vt-btn-quiet" onClick={onReset} disabled={!dirty}>Reset</button>
      </div>
    </section>
  );
}

function Ramps({ system }) {
  return (
    <section className="vt-card db-span-12" aria-labelledby="sy-ramps">
      <div className="vt-card-head"><h2 id="sy-ramps">Primitives: colour ramps</h2><p>OKLCH, 50 to 950, one hue per ramp</p></div>
      <div className="sy-ramps">
        {RAMP_GROUPS.map(([g, label]) => (
          <div key={g} className="sy-ramp">
            <h3>{label}</h3>
            <ul>
              {stepsOf(system, g).map((s) => (
                <li key={s.step}><Swatch hex={s.hex} size="md" label={String(s.step)} role={`${g} ${s.step}`} /><code>{s.hex}</code></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <dl className="sy-scales">
        <div><dt>Spacing</dt><dd>{Object.entries(system.primitives.space).map(([k, v]) => `${k} ${v}`).join(', ')}</dd></div>
        <div><dt>Type</dt><dd>{Object.entries(system.primitives.fontSize).map(([k, v]) => `${k} ${v}`).join(', ')}</dd></div>
        <div><dt>Radius</dt><dd>{Object.entries(system.primitives.radius).map(([k, v]) => `${k} ${v}`).join(', ')}</dd></div>
      </dl>
    </section>
  );
}

function Preview({ system, mode, setMode }) {
  const vars = useMemo(() => previewVars(system, mode), [system, mode]);
  return (
    <section className="vt-card db-span-7" aria-labelledby="sy-prev">
      <div className="vt-card-head">
        <h2 id="sy-prev">Preview</h2>
        <div className="db-pills" role="group" aria-label="Preview mode">
          {['light', 'dark'].map((m) => (
            <button key={m} type="button" className="db-pill" aria-pressed={mode === m} onClick={() => setMode(m)}>{m === 'light' ? 'Light' : 'Dark'}</button>
          ))}
        </div>
      </div>
      <div className="sy-stage" style={vars} role="group" aria-label={`Sample interface in ${mode} mode`}>
        <div className="sy-nav"><strong>Acme</strong><span>Docs</span><span>Pricing</span><button type="button" className="sy-btn sy-btn-primary">Sign up</button></div>
        <h3 className="sy-h1">Ship a calmer interface</h3>
        <p className="sy-p">Body text uses the text token. <a href="#sy-prev" onClick={(e) => e.preventDefault()}>A link uses primary-text.</a> <span className="sy-muted">Muted text is still AA.</span></p>
        <div className="sy-row">
          <button type="button" className="sy-btn sy-btn-primary">Primary action</button>
          <button type="button" className="sy-btn sy-btn-secondary">Secondary</button>
        </div>
        <label className="sy-label" htmlFor="sy-demo-in">Email</label>
        <input id="sy-demo-in" className="sy-input" placeholder="you@company.com" />
        <div className="sy-cards">
          <div className="sy-card"><h4>Card</h4><p>Surface, border and radius come from component tokens.</p></div>
          <div className="sy-card">
            <h4>Status</h4>
            <div className="sy-badges">
              <span className="sy-badge sy-b-success">Success</span>
              <span className="sy-badge sy-b-warning">Warning</span>
              <span className="sy-badge sy-b-danger">Danger</span>
              <span className="sy-badge sy-b-accent">Accent</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Matrix({ system }) {
  const [onlyFail, setOnlyFail] = useState(false);
  const rows = useMemo(() => matrixRows(system).filter((r) => !onlyFail || !r.light.pass || !r.dark.pass), [system, onlyFail]);
  const fails = failingCount(system);
  const cell = (p) => <td><span className={`sy-res ${p.pass ? 'sy-pass' : 'sy-fail'}`}>{p.ratio}:1 {p.pass ? `Pass ${p.level === 'AAA' ? 'AAA' : 'AA'}` : 'Fail'}</span></td>;
  return (
    <section className="vt-card db-span-12" aria-labelledby="sy-mx">
      <div className="vt-card-head">
        <h2 id="sy-mx">Contrast matrix</h2>
        <p>Light {system.summary.light.pass}/{system.summary.light.total} &middot; Dark {system.summary.dark.pass}/{system.summary.dark.total} pairs pass</p>
      </div>
      <p className="sy-status" role="status" aria-live="polite">
        {fails === 0 ? `Every pair meets its target (${system.params.contrast}:1 for text, 3:1 for UI).` : `${fails} pair${fails === 1 ? '' : 's'} cannot reach the target. Lower the chroma, change the brand colour, or lower the target.`}
      </p>
      <label className="sy-check"><input type="checkbox" checked={onlyFail} onChange={(e) => setOnlyFail(e.target.checked)} /> Show only failing pairs</label>
      <div className="db-tablewrap" tabIndex={0} role="region" aria-label="Contrast matrix">
        <table className="db-table">
          <thead><tr><th scope="col">Pair</th><th scope="col">Needs</th><th scope="col">Light</th><th scope="col">Dark</th></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={4}>No failing pairs.</td></tr>}
            {rows.map((r) => (
              <tr key={r.id}>
                <td>
                  <span className="sy-pair">
                    <i aria-hidden style={{ background: r.light.bgHex, color: r.light.fgHex }}>Aa</i>
                    <i aria-hidden style={{ background: r.dark.bgHex, color: r.dark.fgHex }}>Aa</i>
                    <span>{r.fg} on {r.bg}{r.note ? <small> ({r.note})</small> : null}</span>
                  </span>
                </td>
                <td>{r.required}:1</td>
                {cell(r.light)}
                {cell(r.dark)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function ExportPanel({ system, host, systemId, saved }) {
  const [format, setFormat] = useState('css');
  const [copied, copy] = useCopy();
  const fmt = EXPORT_FORMATS.find((f) => f.id === format);
  const text = useMemo(() => fmt.make(system), [fmt, system]);
  const download = () => {
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
    const a = document.createElement('a');
    a.href = url; a.download = fileName(host, format); a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const endpoint = `/api/context/figma?system=${systemId || '<system id>'}`;
  return (
    <section className="vt-card db-span-12" aria-labelledby="sy-exp">
      <div className="vt-card-head"><h2 id="sy-exp">Export</h2><p>Built from what you see, including unsaved changes</p></div>
      <div className="db-tabs" role="group" aria-label="Format">
        {EXPORT_FORMATS.map((f) => (
          <button key={f.id} type="button" className="db-pill" aria-pressed={format === f.id} onClick={() => setFormat(f.id)}>{f.label}</button>
        ))}
      </div>
      <pre className="db-code" tabIndex={0} aria-label={`${fmt.label} output`}><code>{text}</code></pre>
      <div className="db-foot">
        <button type="button" className="vt-btn vt-btn-navy" onClick={() => copy(text, 'all')}>{copied === 'all' ? 'Copied' : `Copy ${fmt.label}`}</button>
        <button type="button" className="vt-btn vt-btn-quiet" onClick={download}>Download</button>
      </div>
      <div className="sy-figma">
        <h3>Figma</h3>
        <p>
          Copy <strong>Figma variables</strong> and paste it into the designlang plugin&apos;s Import JSON box: three collections with Light and Dark modes.
          To sync from the saved system instead, use a context key that follows the latest snapshot (from the project&apos;s Connect panel) and call{' '}
          <code>{endpoint}</code>; it returns the plugin payload. {saved ? '' : 'Save the system first so it has an id.'}
        </p>
      </div>
    </section>
  );
}

function Explainer({ system }) {
  const tiers = [['primitive', 'Primitives'], ['semantic', 'Semantic tokens'], ['component', 'Component tokens']];
  return (
    <section className="vt-card vt-tone-grey db-span-12" aria-labelledby="sy-why">
      <div className="vt-card-head"><h2 id="sy-why">Why each token is what it is</h2><p>{system.decisions.length} decisions, every one a rule</p></div>
      {tiers.map(([tier, label]) => (
        <details key={tier} className="sy-why" open={tier === 'primitive'}>
          <summary>{label} <i>{system.decisions.filter((d) => d.tier === tier).length}</i></summary>
          <ul>
            {system.decisions.filter((d) => d.tier === tier).map((d, i) => (
              <li key={i}><strong>{d.token}{d.mode ? ` (${d.mode})` : ''}</strong>: {d.decision}. <span>{d.why}</span></li>
            ))}
          </ul>
        </details>
      ))}
    </section>
  );
}

function LiveDiff({ system, snapshots }) {
  const latest = snapshots[0]?.id || '';
  const [pick, setPick] = useState(latest);
  const [live, setLive] = useState(null);
  const [err, setErr] = useState(null);
  useEffect(() => { setPick(latest); }, [latest]);
  useEffect(() => {
    if (!pick) return undefined;
    let on = true;
    setErr(null);
    vaultFetch(`/api/vault/snapshots/${encodeURIComponent(pick)}`).then((res) => {
      if (!on) return;
      if (res.ok) setLive(res.body.snapshot); else setErr(res.body?.error || 'Could not load that snapshot.');
    });
    return () => { on = false; };
  }, [pick]);
  const diff = useMemo(() => (live?.data ? diffSystemAgainstSnapshot(system, live.data) : null), [system, live]);
  return (
    <section className="vt-card vt-tone-purple db-span-12" aria-labelledby="sy-diff">
      <div className="vt-card-head">
        <h2 id="sy-diff" style={{ color: 'var(--navy)' }}>Diff against the live site</h2>
        {snapshots.length > 0 && (
          <label className="vt-field" style={{ minWidth: 220 }}>Snapshot
            <select className="vt-select" value={pick} onChange={(e) => setPick(e.target.value)}>
              {snapshots.map((s, i) => <option key={s.id} value={s.id}>{i === 0 ? 'Latest, ' : ''}{formatWhen(s.created_at)}{s.label ? `, ${s.label}` : ''}</option>)}
            </select>
          </label>
        )}
      </div>
      {snapshots.length === 0 && <p className="vt-note">This project has no snapshots to compare with.</p>}
      {err && <p className="vt-error" role="alert">{err}</p>}
      {diff && (
        <>
          <p className="sy-big" role="status" aria-live="polite"><strong>{diff.score}</strong> of 100 match <span>the system covers {Math.round(diff.colors.coverage * 100)}% of the colour the site uses</span></p>
          <dl className="sy-facts">
            <div><dt>Spacing on scale</dt><dd>{diff.spacing.onScale} of {diff.spacing.total}</dd></div>
            <div><dt>Type sizes on scale</dt><dd>{diff.type.onScale} of {diff.type.total}</dd></div>
            <div><dt>Radii on scale</dt><dd>{diff.radius.onScale} of {diff.radius.total}</dd></div>
            {diff.brand && <div><dt>Brand</dt><dd>{diff.brand.live} on the site, {diff.brand.system} in the system ({diff.brand.hueShift} deg hue shift)</dd></div>}
          </dl>
          {diff.colors.off.length > 0 && (
            <>
              <h3 className="sy-h3">Colours on the site that are not in the system</h3>
              <ul className="sy-off">
                {diff.colors.off.map((c) => (
                  <li key={c.hex}><Swatch hex={c.hex} size="sm" /><code>{c.hex}</code><span>nearest {c.nearest} ({c.nearestHex}), distance {c.deltaE}</span></li>
                ))}
              </ul>
            </>
          )}
          {[['Spacing', diff.spacing, 'px'], ['Type', diff.type, 'px'], ['Radius', diff.radius, 'px']].filter(([, d]) => d.off.length).map(([label, d, u]) => (
            <p key={label} className="vt-meta" style={{ color: 'var(--navy)' }}>{label} off the scale: {d.off.slice(0, 10).map((o) => `${o.value}${u} (nearest ${o.nearest}${u})`).join(', ')}</p>
          ))}
        </>
      )}
    </section>
  );
}

// ---- the editor (?id=) --------------------------------------------------------

function Editor({ id }) {
  const { gate, status, data, error, code, refetch } = useVaultData(`/api/vault/systems/${encodeURIComponent(id)}`);
  const [params, setParams] = useState({});
  const [name, setName] = useState('');
  const [mode, setMode] = useState('light');
  const [save, setSave] = useState({ busy: false, error: null, done: false });

  const saved = data?.system;
  useEffect(() => {
    if (saved) { setParams(saved.params || {}); setName(saved.name); }
  }, [saved?.id, saved?.updated_at]); // eslint-disable-line react-hooks/exhaustive-deps

  const snapshot = data?.snapshot;
  const base = useMemo(() => (snapshot ? buildSystem(snapshot, {}) : null), [snapshot]);
  const system = useMemo(() => (snapshot ? buildSystem(snapshot, normalizeParams(params)) : null), [snapshot, params]);
  const dirty = !!saved && (paramsChanged(params, saved.params || {}) || name !== saved.name);
  const touched = Object.values(params).some((v) => v != null);

  const change = (key, value) => { setSave((s) => ({ ...s, done: false })); setParams((p) => ({ ...p, [key]: value })); };

  const doSave = async () => {
    setSave({ busy: true, error: null, done: false });
    const res = await vaultFetch(`/api/vault/systems/${encodeURIComponent(id)}`, { method: 'POST', body: JSON.stringify({ name, params }) });
    if (res.ok) { setSave({ busy: false, error: null, done: true }); refetch(); } else setSave({ busy: false, error: res.body, done: false });
  };

  const remove = async () => {
    if (!window.confirm('Delete this token system? Snapshots are not affected.')) return;
    const res = await vaultFetch(`/api/vault/systems/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.ok) window.location.href = `/projects/system?project=${encodeURIComponent(saved.project_id)}`;
  };

  return (
    <>
      <a href={saved ? `/projects/view?id=${encodeURIComponent(saved.project_id)}` : '/projects'} className="vt-crumb">&larr; Back to the project</a>
      <Gate gate={gate} what="this token system" />
      {!gate && status === 'error' && (code === 'pro_required' ? <ProNote message={error} /> : <ErrorNote error={error} code={code} />)}
      {!gate && (status === 'loading' || status === 'idle') && <div className="vt-skeleton" aria-hidden />}

      {system && base && (
        <>
          <div className="vt-head">
            <div style={{ minWidth: 0 }}>
              <h1 className="vt-title">Token <strong>system</strong></h1>
              <p className="vt-sub">{data.project?.name} &middot; built from the snapshot of {snapshotWhen(data)}</p>
            </div>
            <div className="sy-save">
              <label className="vt-field">Name
                <input className="vt-input" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} disabled={!data.canEdit} />
              </label>
              {data.canEdit && <button type="button" className="vt-btn vt-btn-navy" onClick={doSave} disabled={!dirty || save.busy || !name.trim()}>{save.busy ? 'Saving…' : 'Save'}</button>}
              {data.canEdit && <button type="button" className="vt-btn vt-btn-quiet" onClick={remove}>Delete</button>}
            </div>
          </div>
          <p className="sy-status" role="status" aria-live="polite">{save.done ? 'Saved.' : dirty ? 'You have unsaved changes.' : ''}</p>
          {save.error && <p className="vt-error" role="alert">{save.error.error}</p>}

          <div className="db-bento">
            <div className="db-span-5">
              <Controls params={params} base={base} dirty={touched} onChange={change} onReset={() => setParams({})} />
            </div>
            <Preview system={system} mode={mode} setMode={setMode} />
            <Ramps system={system} />
            <Matrix system={system} />
            <LiveDiff system={system} snapshots={data.snapshots || []} />
            <ExportPanel system={system} host={system.source.host} systemId={saved.id} saved={!dirty} />
            <Explainer system={system} />
          </div>
        </>
      )}
    </>
  );
}

function snapshotWhen(data) {
  const s = (data.snapshots || []).find((x) => x.id === data.system.snapshot_id);
  return s ? formatWhen(s.created_at) : 'a saved copy';
}

export default function SystemView() {
  const id = useQueryParam('id');
  const project = useQueryParam('project');
  if (id === undefined || project === undefined) return <div className="vt-skeleton" aria-hidden />;
  if (id) return <Editor id={id} />;
  if (project) return <NewSystem projectId={project} />;
  return (
    <div className="vt-empty vt-tone-grey">
      <h2>No system chosen</h2>
      <p>Open a project and choose Token system.</p>
      <a className="vt-btn vt-btn-navy" href="/projects">Go to projects</a>
    </div>
  );
}
