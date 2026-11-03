'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '../../../lib/api.js';
import { ErrorNote, Gate, Swatch, vaultFetch, useVaultData } from '../vault-ui';
import { BUNDLE_FILES } from '../../../lib/vault/bundle-names.js';
import { fontsOf, formatWhen, hostOf, paletteOf, spacingRows } from '../../../lib/vault/view.js';
import MonitorsPanel from '../../monitors/MonitorsPanel';
import ProjectAgentPanel from '../../components/context/ProjectAgentPanel';
import { CreateShare } from '../../components/share/SharePanel';
import '../../dashboard/dashboard.css';
import CommentsDrawer, { openComments } from '../../components/workspace/CommentsDrawer';
import AssistantPanel from '../../components/assistant/AssistantPanel';
import DeepOptions from './DeepOptions';
import DeepPanel from './DeepPanel';
import { anyCapture, totalLabel } from '../../../lib/pro-capture.js';
import RobustnessPanel from './RobustnessPanel';
import FontsPanel from './FontsPanel';
import '../../components/fonts/fonts.css';
import './robustness.css';
import StackPanel from './StackPanel';
import AssetsTab from './AssetsTab';

function TabEmpty() {
  return <div className="vt-empty vt-tone-grey"><h2>No snapshot yet</h2><p>Take a snapshot on the Overview tab first.</p></div>;
}

function useQueryParam(name) {
  const [value, setValue] = useState(undefined);
  useEffect(() => { setValue(new URLSearchParams(window.location.search).get(name) || ''); }, [name]);
  return value;
}

// Fetch a protected file with the Supabase token and hand it to the browser.
async function fetchBlob(path) {
  const res = await apiFetch(path);
  if (!res.ok) return { error: res.status === 410 ? 'expired' : 'failed' };
  return { blob: await res.blob() };
}

function Screenshot({ snapshot }) {
  const [src, setSrc] = useState(null);
  const [state, setState] = useState('idle');
  useEffect(() => {
    let url;
    setSrc(null);
    if (!snapshot?.has_screenshot) { setState('expired'); return undefined; }
    setState('loading');
    fetchBlob(`/api/vault/files/${snapshot.id}/shot`).then((r) => {
      if (r.blob) { url = URL.createObjectURL(r.blob); setSrc(url); setState('ready'); } else setState('expired');
    });
    return () => { if (url) URL.revokeObjectURL(url); };
  }, [snapshot?.id, snapshot?.has_screenshot]);

  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="vt-shot" src={src} alt={`Screenshot of ${hostOf(snapshot.url)} when this snapshot was saved`} />;
  }
  return <div className="vt-shot-empty">{state === 'loading' ? 'Loading screenshot…' : 'The screenshot has expired. Everything else is still here.'}</div>;
}

function Downloads({ snapshot }) {
  const [busy, setBusy] = useState(null);
  const [note, setNote] = useState(null);
  if (!snapshot?.has_bundle) return <p className="vt-note">The export files for this snapshot have expired. Read the site again to get fresh ones.</p>;

  const download = async (name) => {
    setBusy(name); setNote(null);
    const r = await fetchBlob(`/api/vault/files/${snapshot.id}/bundle?f=${encodeURIComponent(name)}`);
    setBusy(null);
    if (!r.blob) { setNote(r.error === 'expired' ? 'Those files have expired.' : 'Could not download that file.'); return; }
    const url = URL.createObjectURL(r.blob);
    const a = document.createElement('a');
    a.href = url; a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <>
      <div className="vt-downloads">
        {Object.entries(BUNDLE_FILES).map(([name, label]) => (
          <button key={name} type="button" className="vt-btn vt-btn-quiet vt-btn-sm" disabled={busy === name} onClick={() => download(name)}>
            {busy === name ? 'Preparing…' : label}
          </button>
        ))}
      </div>
      {note && <p className="vt-error" role="alert">{note}</p>}
    </>
  );
}

function Specimens({ data, canComment }) {
  const palette = paletteOf(data, 12);
  const fonts = fontsOf(data);
  const rows = spacingRows(data, data);
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <div className="vt-stack">
      <section className="vt-card" aria-labelledby="vt-pal">
        <div className="vt-card-head"><h2 id="vt-pal">Palette</h2><p>{palette.length} colours</p></div>
        {palette.length ? (
          <div className="vt-palette">
            {palette.map((c) => (
              <div key={c.hex} className="vt-swatch-cell">
                <Swatch hex={c.hex} role={c.role} size="lg" label={c.hex} />
                {canComment && (
                  <button type="button" className="vt-link" aria-label={`Comment on ${c.hex}${c.role ? `, ${c.role}` : ''}`}
                    onClick={() => openComments({ kind: 'token', key: c.role ? `colors.role.${c.role}` : `colors.${c.hex}` })}>Comment</button>
                )}
              </div>
            ))}
          </div>
        ) : <p className="vt-note">No colours were captured.</p>}
      </section>

      <section className="vt-card" aria-labelledby="vt-type">
        <div className="vt-card-head"><h2 id="vt-type">Type</h2><p>{data.sizes?.length ? `${data.sizes.length} sizes` : ''}</p></div>
        {fonts.length ? (
          <div className="vt-type-row">
            {fonts.map((f) => (
              <div key={f.family} className="vt-type-specimen">
                <b style={{ fontFamily: `"${f.family}", system-ui, sans-serif` }}>Aa Gg</b>
                <span>{f.family}{f.role ? `, ${f.role.toLowerCase()}` : ''}</span>
                {canComment && (
                  <button type="button" className="vt-link" style={{ justifySelf: 'start' }} aria-label={`Comment on ${f.family}`}
                    onClick={() => openComments({ kind: 'token', key: `typography.${f.family}` })}>Comment</button>
                )}
              </div>
            ))}
          </div>
        ) : <p className="vt-note">No fonts were captured.</p>}
      </section>

      <section className="vt-card" aria-labelledby="vt-space">
        <div className="vt-card-head"><h2 id="vt-space">Spacing</h2><p>{data.spacing?.base ? `Base unit ${data.spacing.base}px` : ''}</p></div>
        {rows.length ? (
          <div className="vt-scale">
            {rows.map((r) => (
              <div key={r.value} className="vt-bar-row">
                <code>{r.value}px</code>
                <div className="vt-bar-track"><div className="vt-bar" style={{ width: `${Math.max((r.value / max) * 100, 2)}%` }} /></div>
              </div>
            ))}
          </div>
        ) : <p className="vt-note">No spacing scale was captured.</p>}
        <div className="vt-stats" style={{ marginTop: 18 }}>
          {data.radii?.length ? <div className="vt-stat"><strong>{data.radii.length}</strong>radii</div> : null}
          {data.shadows?.length ? <div className="vt-stat"><strong>{data.shadows.length}</strong>shadows</div> : null}
          {data.motion?.durations?.length ? <div className="vt-stat"><strong>{data.motion.durations.length}</strong>durations</div> : null}
          {data.scores?.overall != null ? <div className="vt-stat"><strong>{Math.round(data.scores.overall)}</strong>design score</div> : null}
        </div>
      </section>
    </div>
  );
}

function ComparePicker({ project, timeline, defaultA, defaultB }) {
  const [a, setA] = useState(defaultA);
  const [b, setB] = useState(defaultB);
  useEffect(() => { setA(defaultA); setB(defaultB); }, [defaultA, defaultB]);
  const label = (s) => `${formatWhen(s.created_at)}${s.label ? `, ${s.label}` : ''}`;
  const href = `/projects/diff?id=${encodeURIComponent(project.id)}&a=${a}&b=${b}`;

  if (timeline.length < 2) {
    return <p className="vt-note" style={{ color: 'var(--navy)' }}>Save a second snapshot, then pick two here to see what changed.</p>;
  }
  return (
    <div className="vt-picker">
      <label className="vt-field">Before
        <select className="vt-select" value={a} onChange={(e) => setA(e.target.value)}>
          {timeline.map((s) => <option key={s.id} value={s.id}>{label(s)}</option>)}
        </select>
      </label>
      <label className="vt-field">After
        <select className="vt-select" value={b} onChange={(e) => setB(e.target.value)}>
          {timeline.map((s) => <option key={s.id} value={s.id}>{label(s)}</option>)}
        </select>
      </label>
      <a className={`vt-btn vt-btn-navy ${a === b ? 'is-disabled' : ''}`} href={a === b ? undefined : href} aria-disabled={a === b}>
        {a === b ? 'Pick two different snapshots' : 'Compare'}
      </a>
    </div>
  );
}

// What the deep options delivered, for the note after a re-run.
function deepNote(result, asked) {
  const parts = [];
  for (const [key, label] of [['responsive', 'responsive extraction'], ['interactions', 'interaction capture'], ['edge', 'edge-state capture'], ['provenance', 'provenance']]) {
    if (!asked[key]) continue;
    parts.push(result[key] ? `${label} saved` : `${label} found nothing, so its credits were returned`);
  }
  if (!parts.length) return '';
  const text = parts.join('; ');
  return ` ${text[0].toUpperCase()}${text.slice(1)}.`;
}

// One tab bar for the whole project page. Each id also works as ?tab=<id>.
// Other sections of a project have their own pages and show as links.
const PROJECT_TABS = [
  { id: 'overview', label: 'Overview', aliases: ['design'] },
  { id: 'stack', label: 'Stack' },
  { id: 'robustness', label: 'Robustness' },
  { id: 'edge', label: 'Edge states', aliases: ['edge-states'] },
  { id: 'provenance', label: 'Provenance' },
  { id: 'fonts', label: 'Fonts' },
  { id: 'assets', label: 'Assets' },
];

function tabFromParam(value) {
  if (!value) return null;
  const hit = PROJECT_TABS.find((t) => t.id === value || (t.aliases || []).includes(value));
  return hit ? hit.id : null;
}

const q = encodeURIComponent;
function projectLinks(id) {
  return [
    { label: 'Re-theme my app', href: `/retheme?project=${q(id)}` },
    { label: 'Guidelines', href: `/projects/guidelines?id=${q(id)}` },
    { label: 'UI kit', href: `/projects/kit?id=${q(id)}` },
    { label: 'Docs site', href: `/projects/docs?id=${q(id)}` },
    { label: 'Design Debt', href: `/projects/debt?id=${q(id)}` },
    { label: 'Token system', href: `/projects/system?project=${q(id)}` },
    { label: 'Deep Crawl', href: `/projects/deep?id=${q(id)}` },
  ];
}

function ProjectTabs({ tab, onTab, links }) {
  return (
    <div className="rb-tabs" role="tablist" aria-label="Project sections">
      {PROJECT_TABS.map((t) => (
        <button key={t.id} type="button" role="tab" id={`tab-${t.id}`} aria-selected={tab === t.id} aria-controls="panel-main" className="rb-tab" onClick={() => onTab(t.id)}>{t.label}</button>
      ))}
      {links.map((l) => (
        <a key={l.label} className="rb-tab rb-tab-link" href={l.href}>{l.label}</a>
      ))}
    </div>
  );
}

export default function ProjectView() {
  const id = useQueryParam('id');
  const snapshotParam = useQueryParam('snapshot');
  const tabParam = useQueryParam('tab');
  const [tab, setTab] = useState('overview');
  useEffect(() => { const t = tabFromParam(tabParam); if (t) setTab(t); }, [tabParam]);
  const [selected, setSelected] = useState(null);
  useEffect(() => { if (snapshotParam) setSelected(snapshotParam); }, [snapshotParam]);
  const path = id ? `/api/vault/projects/${encodeURIComponent(id)}${selected ? `?snapshot=${selected}` : ''}` : null;
  const { gate, status, data, error, code, refetch } = useVaultData(path);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [note, setNote] = useState(null);
  const [deep, setDeep] = useState({ responsive: false, interactions: false, edge: false, provenance: false });

  const rerun = async () => {
    setBusy(true); setActionError(null); setNote(null);
    const res = await vaultFetch(`/api/vault/projects/${id}/rerun`, { method: 'POST', body: JSON.stringify(anyCapture(deep) ? { deep } : {}) });
    setBusy(false);
    if (!res.ok) { setActionError(res.body); return; }
    setNote(`${res.body.duplicate ? 'Nothing changed since the last snapshot, so nothing new was saved.' : 'Saved a new snapshot.'}${res.body.deep ? deepNote(res.body.deep, deep) : ''}`);
    setSelected(null);
    refetch();
  };

  const baseline = async (snap) => {
    setActionError(null); setNote(null);
    const res = await vaultFetch(`/api/vault/snapshots/${snap.id}/baseline`, { method: 'POST', body: '{}' });
    if (!res.ok) { setActionError(res.body); return; }
    setNote(res.body.monitors_updated
      ? 'Rolled back: the monitor on this page now compares against this snapshot.'
      : 'Marked as the baseline. A monitor added for this page will compare against it.');
    refetch();
  };

  const pin = async (snap) => {
    const res = await vaultFetch(`/api/vault/snapshots/${snap.id}`, { method: 'POST', body: JSON.stringify({ pinned: !snap.pinned }) });
    if (!res.ok) setActionError(res.body); else refetch();
  };

  if (id === '') {
    return (
      <div className="vt-empty vt-tone-grey">
        <h2>No project chosen</h2>
        <p>Open one of your projects to see its timeline.</p>
        <a className="vt-btn vt-btn-navy" href="/projects">Go to projects</a>
      </div>
    );
  }

  const project = data?.project;
  const canEdit = data ? data.role !== 'viewer' : false;
  const timeline = data?.timeline || [];
  const current = data?.current;
  const latestTwo = timeline.length >= 2 ? [timeline[1].id, timeline[0].id] : ['', ''];

  return (
    <>
      <a href="/projects" className="vt-crumb">&larr; All projects</a>
      <Gate gate={gate} what="this project" />
      {!gate && status === 'error' && <ErrorNote error={error} code={code} />}
      {!gate && (status === 'loading' || status === 'idle') && <div className="vt-skeleton" aria-hidden />}

      {project && (
        <>
          <div className="vt-head">
            <div style={{ minWidth: 0 }}>
              <h1 className="vt-title">{project.name}</h1>
              <p className="vt-sub">
                <a href={project.root_url} target="_blank" rel="noreferrer" style={{ textDecoration: 'underline', textUnderlineOffset: 3 }}>{hostOf(project.root_url)}</a>
                {' '}&middot; {timeline.length} {timeline.length === 1 ? 'snapshot' : 'snapshots'}
                {data.limits ? ` of ${data.limits.max_snapshots_per_project} allowed` : ''}
              </p>
            </div>
            <div className="vt-chips">
              <CommentsDrawer snapshot={current} />
              {canEdit && (
                <button type="button" className="vt-btn" onClick={rerun} disabled={busy}>
                  {busy ? 'Reading the site…' : totalLabel(deep)}
                </button>
              )}
            </div>
          </div>
          {busy && <p className="vt-note" role="status">Reading {hostOf(project.root_url)}. {anyCapture(deep) ? 'Deep options take a minute or two.' : 'This takes about 20 seconds.'}</p>}
          {note && <p className="vt-banner" role="status" style={{ padding: '12px 18px', borderRadius: 16, background: 'var(--lime)', color: 'var(--navy)', fontWeight: 500 }}>{note}</p>}
          {actionError && <ErrorNote error={actionError.error} code={actionError.code} />}
          <ProjectTabs tab={tab} onTab={setTab} links={projectLinks(id)} />
          {tab !== 'overview' ? (
            <div role="tabpanel" id="panel-main" aria-labelledby={`tab-${tab}`}>
              {tab === 'assets' && <AssetsTab projectId={id} canEdit={canEdit} />}
              {tab === 'fonts' && <FontsPanel projectId={id} canEdit={canEdit} />}
              {tab === 'robustness' && <RobustnessPanel projectId={id} project={project} canEdit={canEdit} />}
              {tab === 'stack' && (current ? <StackPanel projectId={id} snapshotId={current.id} /> : <TabEmpty />)}
              {tab === 'edge' && (current ? <DeepPanel snapshot={current} only="edge" /> : <TabEmpty />)}
              {tab === 'provenance' && (current ? <DeepPanel snapshot={current} only="provenance" /> : <TabEmpty />)}
            </div>
          ) : (
          <div role="tabpanel" id="panel-main" aria-labelledby="tab-overview">
          {canEdit && <DeepOptions deep={deep} onChange={setDeep} limits={data.limits} disabled={busy} />}

          {timeline.length === 0 ? (
            <div className="vt-empty vt-tone-lime">
              <h2>Take the first snapshot</h2>
              <p>Read {hostOf(project.root_url)} now and this project starts its history. Each later read can be compared with this one.</p>
              {canEdit
                ? <button type="button" className="vt-btn vt-btn-navy" onClick={rerun} disabled={busy}>{busy ? 'Reading…' : 'Read it now (1 credit)'}</button>
                : <p className="vt-note" style={{ color: 'var(--navy)' }}>An editor needs to take the first snapshot.</p>}
            </div>
          ) : (
            <div className="vt-layout">
              <div className="vt-stack">
                <section className="vt-card" aria-labelledby="vt-tl">
                  <div className="vt-card-head"><h2 id="vt-tl">Timeline</h2><p>Newest first</p></div>
                  <ol className="vt-timeline">
                    {timeline.map((s) => (
                      <li key={s.id}>
                        <span className="vt-dot" aria-hidden><i /></span>
                        <div className="vt-snap" aria-current={current?.id === s.id}>
                          <div className="vt-snap-top">
                            <span className="vt-snap-when">{formatWhen(s.created_at)}</span>
                            {s.is_baseline && <span className="vt-chip vt-chip-base">Baseline</span>}
                            {s.pinned && <span className="vt-chip vt-chip-pin">Pinned</span>}
                          </div>
                          <div className="vt-snap-strip" aria-hidden>
                            {paletteOf({ roles: s.roles }, 6).map((c) => <Swatch key={c.hex} hex={c.hex} size="sm" />)}
                          </div>
                          {(s.label || s.source === 'monitor' || s.source === 'deep') && <span className="vt-meta">{s.label || (s.source === 'deep' ? 'From a Deep Crawl' : 'From a monitor')}</span>}
                          <div className="vt-snap-actions">
                            {current?.id !== s.id && <button type="button" className="vt-link" onClick={() => setSelected(s.id)}>View</button>}
                            {canEdit && <button type="button" className="vt-link" onClick={() => pin(s)}>{s.pinned ? 'Unpin' : 'Pin'}</button>}
                            {canEdit && !s.is_baseline && (
                              <button type="button" className="vt-link" aria-label={`Make the snapshot from ${formatWhen(s.created_at)} the baseline monitors compare against`} onClick={() => baseline(s)}>Make baseline</button>
                            )}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ol>
                </section>

                <section className="vt-card vt-tone-purple" aria-labelledby="vt-cmp">
                  <div className="vt-card-head"><h2 id="vt-cmp" style={{ color: 'var(--navy)' }}>Compare</h2></div>
                  <ComparePicker project={project} timeline={timeline} defaultA={latestTwo[0]} defaultB={latestTwo[1]} />
                </section>

                <MonitorsPanel projectId={id} compact workspaceId={project.workspace_id} />
              </div>

              <div className="vt-stack">
                {current && (
                  <>
                    <section className="vt-card" aria-labelledby="vt-cur">
                      <div className="vt-card-head">
                        <h2 id="vt-cur">{current.id === timeline[0].id ? 'Latest snapshot' : 'Snapshot'}</h2>
                        <p>{formatWhen(current.created_at)}</p>
                      </div>
                      <Screenshot snapshot={current} />
                    </section>
                    <DeepPanel snapshot={current} />
                    <Specimens data={current.data} canComment={canEdit} />
                    <section className="vt-card vt-tone-lime" aria-labelledby="vt-exp">
                      <div className="vt-card-head"><h2 id="vt-exp" style={{ color: 'var(--navy)' }}>Export this snapshot</h2></div>
                      <Downloads snapshot={current} />
                      <p style={{ margin: '12px 0 0' }}><a className="vt-btn vt-btn-quiet vt-btn-sm" href={`/projects/tokens?id=${encodeURIComponent(current.id)}`}>Explore tokens</a> <a className="vt-btn vt-btn-quiet vt-btn-sm" href={`/projects/system?project=${encodeURIComponent(project.id)}`}>Token system</a></p>
                    </section>
                    <section className="vt-card vt-tone-grey" aria-labelledby="vt-share-proj">
                      <div className="vt-card-head"><h2 id="vt-share-proj">Share this project</h2><p>Read-only, revocable</p></div>
                      <CreateShare kind="project" project={project.id} tone="quiet" />
                    </section>
                  </>
                )}
              </div>
            </div>
          )}
          {/* Agent tokens and the assistant need room for their two columns, so
              they run the full width under the timeline and the snapshot. */}
          {timeline.length > 0 && (
            <div className="vt-stack" style={{ marginTop: 18 }}>
              <ProjectAgentPanel projectId={id} />
              <AssistantPanel projectId={id} />
            </div>
          )}
          </div>
          )}
        </>
      )}
    </>
  );
}
