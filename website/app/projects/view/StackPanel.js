'use client';

// The Stack tab on the project page: what the site is built with, grouped into
// cards, with version chips and an evidence drawer. Free plans see names;
// Pro adds versions, confidence, evidence, config hints and the history.

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { vaultFetch } from '../vault-ui';
import { formatWhen } from '../../../lib/vault/view.js';
import { shortVersion } from '../../../lib/stack-xray/format.js';
import './stack.css';

const TONES = ['purple', 'lime', 'grey', 'purple', 'grey', 'lime', 'purple', 'grey', 'lime'];
const KIND_LABEL = { exact: 'Exact', floor: 'At least', major: 'Major only', build: 'Build id' };


function Mark({ name, logo, marks }) {
  const d = logo && marks?.[logo];
  return (
    <span className="sx-mark" aria-hidden>
      {d
        ? <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d={d} /></svg>
        : <b>{name.replace(/[^A-Za-z0-9]/g, '').slice(0, 2)}</b>}
    </span>
  );
}

function VersionChip({ item, full = false }) {
  if (!item.version) return null;
  const shown = full ? item.version : shortVersion(item.version);
  const title = [shown !== item.version ? item.version : null, item.versionNote].filter(Boolean).join(' · ');
  return (
    <span className={`sx-ver sx-ver-${item.versionKind || 'exact'}`} title={title || undefined}>
      {shown}
    </span>
  );
}

function Tile({ item, marks, pro, onOpen }) {
  const pct = item.confidence != null ? Math.round(item.confidence * 100) : null;
  return (
    <li className="sx-tile">
      <Mark name={item.name} logo={item.logo} marks={marks} />
      <div className="sx-tile-main">
        <div className="sx-tile-name">
          <span className="vt-clip">{item.name}</span>
          {item.implied && <em className="sx-implied">implied</em>}
        </div>
        <div className="sx-tile-meta">
          {pro ? <VersionChip item={item} /> : <span className="sx-lock" title="Versions are part of Pro">Version: Pro</span>}
          {pro && pct != null && <span className="sx-conf" aria-label={`Confidence ${pct}%`}><i style={{ width: `${pct}%` }} /></span>}
        </div>
      </div>
      {pro && (
        <button type="button" className="sx-ev-btn" onClick={() => onOpen(item)} aria-label={`Evidence for ${item.name}`}>
          Evidence
        </button>
      )}
    </li>
  );
}

function Drawer({ item, marks, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    const prev = document.activeElement;
    ref.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); prev?.focus?.(); };
  }, [onClose]);

  const extras = item.extras ? Object.entries(item.extras).filter(([k]) => k !== 'config') : [];
  const config = item.extras?.config;
  return (
    <div className="sx-scrim" onClick={onClose}>
      <aside className="sx-drawer" role="dialog" aria-modal="true" aria-labelledby="sx-drawer-title" ref={ref} tabIndex={-1} onClick={(e) => e.stopPropagation()}>
        <div className="sx-drawer-head">
          <Mark name={item.name} logo={item.logo} marks={marks} />
          <div style={{ minWidth: 0 }}>
            <h3 id="sx-drawer-title">{item.name}</h3>
            <p className="vt-meta">{item.confidence != null ? `${Math.round(item.confidence * 100)}% confident` : 'Confidence not recorded'}</p>
          </div>
          <button type="button" className="sx-close" onClick={onClose} aria-label="Close evidence">&times;</button>
        </div>

        <section>
          <h4>Version</h4>
          {item.version ? (
            <p className="sx-line"><VersionChip item={item} full /> <span>{KIND_LABEL[item.versionKind]}</span></p>
          ) : <p className="sx-line">Not exposed by this page.</p>}
          {item.versionNote && <p className="vt-meta">{item.versionNote}</p>}
        </section>

        <section>
          <h4>Evidence</h4>
          {item.evidence?.length ? (
            <ul className="sx-evidence">
              {item.evidence.map((e, i) => (
                <li key={i}><span className="sx-ev-type">{e.type}</span><code>{e.detail}</code></li>
              ))}
            </ul>
          ) : <p className="vt-meta">No evidence was kept for this snapshot.</p>}
        </section>

        {extras.length > 0 && (
          <section>
            <h4>Details</h4>
            <dl className="sx-kv">
              {extras.map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{Array.isArray(v) ? v.join(', ') : String(v)}</dd></div>))}
            </dl>
          </section>
        )}

        {config && (
          <section>
            <h4>Config hints</h4>
            <div className="vt-chips">
              {config.darkMode && <span className="vt-chip vt-chip-kind">dark mode: {config.darkMode}</span>}
              {config.prefix && <span className="vt-chip vt-chip-kind">prefix {config.prefix}</span>}
              {config.layers && <span className="vt-chip vt-chip-kind">layers: {config.layers.join(' \u2192 ')}</span>}
              {(config.plugins || []).map((p) => <span key={p} className="vt-chip vt-chip-kind">plugin: {p}</span>)}
              {(config.customColors || []).map((c) => <span key={c} className="vt-chip vt-chip-kind">colour: {c}</span>)}
              {(config.semanticColors || []).length > 0 && <span className="vt-chip vt-chip-kind">CSS-variable theme</span>}
              {config.arbitraryValues > 0 && <span className="vt-chip vt-chip-kind">{config.arbitraryValues} arbitrary values</span>}
              {config.utilityClasses > 0 && <span className="vt-chip vt-chip-kind">{config.utilityClasses} utilities</span>}
            </div>
          </section>
        )}
        <p className="vt-meta" style={{ marginTop: 18 }}>Evidence is what the page, its headers and its scripts said, so you can check it yourself.</p>
      </aside>
    </div>
  );
}

function change(c) {
  if (c.kind === 'changed') return `${c.from || 'unversioned'} → ${c.to || 'unversioned'}`;
  const v = c.from || c.to;
  return `${c.kind === 'added' ? 'appeared' : 'vanished'}${v ? ` (${v})` : ''}`;
}

function History({ events }) {
  if (!events.length) return <p className="vt-note">No changes yet. When a read finds a different stack, it shows up here and in the monitor diff.</p>;
  return (
    <ol className="sx-history">
      {events.map((ev) => (
        <li key={ev.snapshotId}>
          <span className="sx-when">{formatWhen(ev.at)}{ev.source === 'monitor' ? ' · monitor' : ''}</span>
          <ul>
            {ev.changes.map((c) => (
              <li key={c.id} className={`sx-chg sx-chg-${c.kind}`}>
                <span className={`vt-chip sx-sev sx-sev-${c.severity}`}>{c.severity}</span>
                <b>{c.name}</b> <span>{change(c)}</span>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}

export default function StackPanel({ projectId, snapshotId }) {
  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  const [marks, setMarks] = useState(null);
  const [open, setOpen] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setState({ status: 'loading', data: null, error: null });
    const q = snapshotId ? `?snapshot=${encodeURIComponent(snapshotId)}` : '';
    vaultFetch(`/api/vault/stack/${encodeURIComponent(projectId)}${q}`).then((res) => {
      if (cancelled) return;
      setState(res.ok ? { status: 'ready', data: res.body, error: null } : { status: 'error', data: null, error: res.body?.error || 'Could not load the stack.' });
    });
    return () => { cancelled = true; };
  }, [projectId, snapshotId]);

  // The marks are ~90 KB of path data: fetched when this tab is first opened.
  useEffect(() => {
    let cancelled = false;
    import('../../../lib/stack-xray/logos.js').then((m) => { if (!cancelled) setMarks(m.LOGOS); }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  if (state.status === 'loading') return <div className="vt-skeleton" aria-hidden />;
  if (state.status === 'error') return <p className="vt-error" role="alert">{state.error}</p>;

  const { data } = state;
  const total = data.groups.reduce((n, g) => n + g.items.length, 0);

  if (!data.detected) {
    return (
      <section className="vt-card vt-tone-grey">
        <div className="vt-card-head"><h2>Stack</h2></div>
        <p className="vt-note">This snapshot was saved before stack detection existed. Read the site again to see what it is built with.</p>
      </section>
    );
  }

  return (
    <div className="vt-stack sx-root">
      <section className="vt-card vt-tone-purple sx-summary" aria-labelledby="sx-title">
        <div className="vt-card-head">
          <h2 id="sx-title" style={{ color: 'var(--navy)' }}>Stack X-ray</h2>
          <p style={{ color: 'var(--navy)', opacity: 0.7 }}>{total} {total === 1 ? 'technology' : 'technologies'} &middot; signatures v{data.signaturesVersion}</p>
        </div>
        <div className="vt-chips">
          {data.groups.map((g) => <a key={g.id} className="sx-jump" href={`#sx-${g.id}`}>{g.label} <b>{g.items.length}</b></a>)}
        </div>
        {data.locked && (
          <div className="sx-upsell">
            <p><b>Versions, evidence and history are part of Pro.</b> You can see what the site uses. Pro adds which release, how sure we are, the proof, and a log of every change between snapshots.</p>
            <Link className="vt-btn vt-btn-navy vt-btn-sm" href="/pricing">See Pro</Link>
          </div>
        )}
      </section>

      {total === 0 && (
        <p className="vt-note">No known framework, library or service was found. The page is probably hand-built, or its bundles do not say what they contain.</p>
      )}

      <div className="sx-bento">
        {data.groups.map((g, i) => (
          <section key={g.id} id={`sx-${g.id}`} className={`vt-card sx-group vt-tone-${TONES[i % TONES.length]}`} aria-labelledby={`sx-h-${g.id}`}>
            <div className="vt-card-head">
              <h2 id={`sx-h-${g.id}`} style={{ color: 'var(--navy)' }}>{g.label}</h2>
              <p style={{ color: 'var(--navy)', opacity: 0.7 }}>{g.items.length}</p>
            </div>
            <ul className="sx-tiles">
              {g.items.map((item) => <Tile key={item.id} item={item} marks={marks} pro={!data.locked} onOpen={setOpen} />)}
            </ul>
          </section>
        ))}
      </div>

      {!data.locked && (
        <section className="vt-card" aria-labelledby="sx-hist">
          <div className="vt-card-head">
            <h2 id="sx-hist">Changes over time</h2>
            <p>{data.snapshotsWithStack} {data.snapshotsWithStack === 1 ? 'snapshot' : 'snapshots'} with a stack</p>
          </div>
          <History events={data.history} />
        </section>
      )}

      {open && <Drawer item={open} marks={marks} onClose={() => setOpen(null)} />}
    </div>
  );
}
