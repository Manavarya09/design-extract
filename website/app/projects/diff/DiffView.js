'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '../../../lib/api.js';
import { ErrorNote, Gate, ScoreRing, SeverityChip, Swatch, vaultFetch } from '../vault-ui';
import useAccount from '../../components/account/useAccount';
import { CreateShare } from '../../components/share/SharePanel';
import '../../dashboard/dashboard.css';
import {
  countBySeverity, describeKind, fontsOf, formatWhen, groupChanges, hostOf, isHex, labelFor, paletteOf, show,
  spacingRows, verdict,
} from '../../../lib/vault/view.js';

function useParams() {
  const [p, setP] = useState(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setP({ id: q.get('id') || '', a: q.get('a') || '', b: q.get('b') || '' });
  }, []);
  return p;
}

const stack = (f) => `"${f}", system-ui, sans-serif`;

function Arrow() {
  return (
    <svg className="vt-arrow" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-label="became" role="img">
      <path d="M4 10h12M11 5l5 5-5 5" />
    </svg>
  );
}

function Value({ v, kind, side }) {
  if (isHex(v)) {
    return <span className="vt-pair"><Swatch hex={v} size="md" /><code>{v}</code></span>;
  }
  const gone = kind === 'removed' && side === 'from';
  const added = kind === 'added' && side === 'to';
  return <span className={`vt-value ${gone ? 'vt-value-gone' : ''} ${added ? 'vt-value-new' : ''}`}>{show(v)}</span>;
}

function ChangeRow({ change }) {
  const isFont = /^font\./.test(change.key);
  return (
    <li className="vt-change" style={{ listStyle: 'none' }}>
      <div className="vt-change-name">
        <span>{labelFor(change)}</span>
        <span className="vt-chip vt-chip-kind">{describeKind(change.kind)}</span>
        <SeverityChip severity={change.severity} />
      </div>
      {change.deltaE != null && <span className="vt-delta">shift of {change.deltaE} dE</span>}
      <div className="vt-change-flow">
        {isFont ? (
          <>
            <FontFace family={change.from} />
            <Arrow />
            <FontFace family={change.to} />
          </>
        ) : (
          <>
            <Value v={change.from} kind={change.kind} side="from" />
            <Arrow />
            <Value v={change.to} kind={change.kind} side="to" />
          </>
        )}
      </div>
    </li>
  );
}

function FontFace({ family }) {
  if (!family) return <span className="vt-value">none</span>;
  return (
    <span className="vt-type-specimen" style={{ minWidth: 150 }}>
      <b style={{ fontFamily: stack(family), fontSize: 30 }}>Aa Gg</b>
      <span>{family}</span>
    </span>
  );
}

function PaletteBeforeAfter({ a, b }) {
  const pa = paletteOf(a, 10);
  const pb = paletteOf(b, 10);
  const row = (list) => (
    <div className="vt-chips" style={{ gap: 6 }}>
      {list.length ? list.map((c) => <Swatch key={c.hex} hex={c.hex} size="md" role={c.role} />) : <span className="vt-note">none</span>}
    </div>
  );
  return (
    <div className="vt-vs">
      <div className="vt-vs-side"><b>Before</b>{row(pa)}</div>
      <div className="vt-vs-side"><b>After</b>{row(pb)}</div>
    </div>
  );
}

function TypeSideBySide({ a, b }) {
  const fa = fontsOf(a);
  const fb = fontsOf(b);
  const col = (list, title) => (
    <div className="vt-stack" style={{ gap: 10 }}>
      <b className="vt-meta" style={{ textTransform: 'uppercase', letterSpacing: '.08em' }}>{title}</b>
      {list.length ? list.slice(0, 2).map((f) => (
        <div key={f.family} className="vt-type-specimen">
          <b style={{ fontFamily: stack(f.family) }}>Aa Gg</b>
          <span>{f.family}{f.role ? `, ${f.role.toLowerCase()}` : ''}</span>
        </div>
      )) : <div className="vt-type-specimen"><span>No fonts captured</span></div>}
    </div>
  );
  return <div className="vt-vs">{col(fa, 'Before')}{col(fb, 'After')}</div>;
}

function SpacingBars({ a, b }) {
  const rows = spacingRows(a, b);
  if (!rows.length) return <p className="vt-note">Neither snapshot captured a spacing scale.</p>;
  const max = Math.max(...rows.map((r) => r.value), 1);
  const w = (v) => `${Math.max((v / max) * 100, 2)}%`;
  return (
    <>
      <div className="vt-chips" style={{ marginBottom: 12 }}>
        <span className="vt-meta"><span className="vt-bar" style={{ display: 'inline-block', width: 24, verticalAlign: 'middle' }} /> Before</span>
        <span className="vt-meta"><span className="vt-bar vt-bar-b" style={{ display: 'inline-block', width: 24, verticalAlign: 'middle' }} /> After</span>
      </div>
      <div className="vt-scale">
        {rows.map((r) => (
          <div key={r.value} className="vt-bar-row">
            <code>{r.value}px</code>
            <div className="vt-bar-track">
              <div className={`vt-bar ${r.a ? '' : 'vt-bar-ghost'}`} style={{ width: w(r.value) }} title={r.a ? 'In the before snapshot' : 'Not in the before snapshot'} />
              <div className={`vt-bar vt-bar-b ${r.b ? '' : 'vt-bar-ghost'}`} style={{ width: w(r.value) }} title={r.b ? 'In the after snapshot' : 'Not in the after snapshot'} />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function Shot({ id, caption }) {
  const [src, setSrc] = useState(null);
  useEffect(() => {
    let url;
    apiFetch(`/api/vault/files/${id}/shot`).then(async (res) => {
      if (res.ok) { url = URL.createObjectURL(await res.blob()); setSrc(url); }
    }).catch(() => {});
    return () => { if (url) URL.revokeObjectURL(url); };
  }, [id]);
  return (
    <figure>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img className="vt-shot" src={src} alt={`${caption} screenshot`} /> : <div className="vt-shot-empty">Loading…</div>}
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

function VisualCard({ a, b }) {
  const [visual, setVisual] = useState(undefined);
  const both = a.has_screenshot && b.has_screenshot;
  useEffect(() => {
    if (!both) return;
    vaultFetch(`/api/vault/compare?a=${a.id}&b=${b.id}&visual=1`).then((r) => setVisual(r.ok ? r.body.visual : null));
  }, [a.id, b.id, both]);

  return (
    <section className="vt-card" aria-labelledby="vt-vis">
      <div className="vt-card-head">
        <h2 id="vt-vis">Screenshots</h2>
        {visual?.changedPct != null && <p>{visual.changedPct < 0.5 ? 'Visually the same' : `${visual.changedPct.toFixed(1)}% of pixels changed`}</p>}
      </div>
      {both ? (
        <div className="vt-shotpair">
          <Shot id={a.id} caption="Before" />
          <Shot id={b.id} caption="After" />
          {visual?.diffPng && (
            <figure>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="vt-shot" src={visual.diffPng} alt="Changed areas highlighted" />
              <figcaption>Changed areas</figcaption>
            </figure>
          )}
        </div>
      ) : (
        <p className="vt-note">One of these snapshots has no screenshot, or it has expired, so there is no visual comparison. The token comparison above is unaffected.</p>
      )}
    </section>
  );
}

export default function DiffView() {
  const params = useParams();
  const { enabled, loading, user } = useAccount();
  const [state, setState] = useState({ status: 'idle' });

  useEffect(() => {
    if (!user || !params?.a || !params?.b) return;
    setState({ status: 'loading' });
    vaultFetch(`/api/vault/compare?a=${encodeURIComponent(params.a)}&b=${encodeURIComponent(params.b)}`).then((r) => {
      setState(r.ok ? { status: 'ready', data: r.body } : { status: 'error', error: r.body?.error || 'Could not compare.', code: r.body?.code });
    });
  }, [user, params]);

  const gate = !enabled && !loading ? 'disabled' : loading ? 'loading' : !user ? 'signed-out' : null;
  const back = params?.id ? `/projects/view?id=${encodeURIComponent(params.id)}` : '/projects';

  if (params && (!params.a || !params.b)) {
    return (
      <div className="vt-empty vt-tone-grey">
        <h2>Pick two snapshots</h2>
        <p>Open a project, choose a before and an after, and the differences show up here.</p>
        <a className="vt-btn vt-btn-navy" href="/projects">Go to projects</a>
      </div>
    );
  }

  const d = state.data;
  const diff = d?.diff;
  const groups = diff ? groupChanges(diff.changes) : [];
  const counts = diff ? countBySeverity(diff.changes) : null;
  const tone = diff?.severity === 'major' ? 'vt-tone-purple' : diff?.severity === 'none' ? 'vt-tone-lime' : 'vt-tone-purple';

  return (
    <>
      <a href={back} className="vt-crumb">&larr; Back to the project</a>
      <Gate gate={gate} what="this comparison" />
      {!gate && state.status === 'error' && <ErrorNote error={state.error} code={state.code} />}
      {!gate && (state.status === 'loading' || state.status === 'idle') && <div className="vt-skeleton" aria-hidden />}

      {d && (
        <>
          <div className="vt-head">
            <div style={{ minWidth: 0 }}>
              <h1 className="vt-title">What <strong>changed</strong></h1>
              <p className="vt-sub">{hostOf(d.b.url)}, {d.a.source === 'archive' ? d.a.label : formatWhen(d.a.created_at)} to {d.b.source === 'archive' ? d.b.label : formatWhen(d.b.created_at)}</p>
            </div>
          </div>

          <div className="vt-stack">
            <section className={`vt-card vt-diff-hero ${tone}`} aria-labelledby="vt-verdict">
              <ScoreRing score={diff.score} severity={diff.severity} />
              <div>
                <h2 id="vt-verdict">{verdict(diff)}</h2>
                <p>{diff.severity === 'none' ? 'The design system held steady. Small measurement noise is filtered out.' : 'Change score blends colour, type, spacing, shape and motion. Higher means further apart.'}</p>
                <div className="vt-chips">
                  <SeverityChip severity={diff.severity} />
                  {counts.major > 0 && <span className="vt-chip vt-chip-kind">{counts.major} major</span>}
                  {counts.minor > 0 && <span className="vt-chip vt-chip-kind">{counts.minor} minor</span>}
                  {counts.patch > 0 && <span className="vt-chip vt-chip-kind">{counts.patch} patch</span>}
                </div>
              </div>
            </section>

            <section className="vt-card vt-tone-grey" aria-labelledby="vt-share-cmp">
              <div className="vt-card-head"><h2 id="vt-share-cmp">Share this comparison</h2><p>Read-only, revocable</p></div>
              <CreateShare kind="compare" a={d.a.id} b={d.b.id} tone="quiet" />
            </section>

            <section className="vt-card" aria-labelledby="vt-pal2">
              <div className="vt-card-head"><h2 id="vt-pal2">Colour, before and after</h2></div>
              <PaletteBeforeAfter a={d.a_data} b={d.b_data} />
            </section>

            <section className="vt-card" aria-labelledby="vt-type2">
              <div className="vt-card-head"><h2 id="vt-type2">Type, side by side</h2></div>
              <TypeSideBySide a={d.a_data} b={d.b_data} />
            </section>

            <section className="vt-card" aria-labelledby="vt-sp2">
              <div className="vt-card-head"><h2 id="vt-sp2">Spacing</h2><p>{d.b_data.spacing?.base && d.a_data.spacing?.base !== d.b_data.spacing.base ? `Base ${d.a_data.spacing?.base ?? '?'}px to ${d.b_data.spacing.base}px` : ''}</p></div>
              <SpacingBars a={d.a_data} b={d.b_data} />
            </section>

            {groups.length === 0 ? (
              <div className="vt-empty vt-tone-lime">
                <h2>Nothing moved</h2>
                <p>These two snapshots describe the same design system. Read the site again after its next release and compare then.</p>
                <a className="vt-btn vt-btn-navy" href={back}>Back to the project</a>
              </div>
            ) : groups.map((g) => (
              <section key={g.id} className="vt-card" aria-labelledby={`vt-g-${g.id}`}>
                <div className="vt-card-head">
                  <h2 id={`vt-g-${g.id}`}>{g.label}</h2>
                  <SeverityChip severity={g.worst} />
                </div>
                <ul style={{ margin: 0, padding: 0 }}>
                  {g.changes.map((c) => <ChangeRow key={`${c.key}-${c.kind}`} change={c} />)}
                </ul>
              </section>
            ))}

            {diff.suppressed?.length > 0 && (
              <section className="vt-card vt-tone-grey" aria-labelledby="vt-sup">
                <div className="vt-card-head"><h2 id="vt-sup">Held back as noise</h2><p>{diff.suppressed.length} not counted</p></div>
                <ul className="vt-suppressed">
                  {diff.suppressed.map((s) => <li key={s.key}><code>{s.key}</code>: {s.reason}</li>)}
                </ul>
              </section>
            )}

            <VisualCard a={d.a} b={d.b} />
          </div>
        </>
      )}
    </>
  );
}
