'use client';

// The public, read-only page behind a share link. No sign-in. It only ever
// holds what GET /api/share/:token returns, which has been stripped of
// anything private on the server.

import { useEffect, useMemo, useState } from 'react';
import { API_BASE } from '../../lib/api.js';
import { Swatch, SeverityChip, ScoreRing } from '../projects/vault-ui';
import useCopy from '../components/share/useCopy';
import { EXPORT_FORMATS, tokenRows } from '../../lib/dashboard/tokens.js';
import { isShareToken } from '../../lib/dashboard/share.js';
import {
  countBySeverity, describeKind, fontsOf, formatWhen, groupChanges, hostOf, isHex, labelFor, paletteOf, show, spacingRows,
} from '../../lib/vault/view.js';
import '../dashboard/dashboard.css';

async function loadShare(token) {
  try {
    const res = await fetch(`${API_BASE}/api/share/${encodeURIComponent(token)}`, { cache: 'no-store' });
    const body = await res.json().catch(() => null);
    if (res.ok) return { ok: true, body };
    return { ok: false, status: res.status, body };
  } catch {
    return { ok: false, status: 0, body: { error: 'Could not reach designlang. Check your connection and try again.' } };
  }
}

function Specimens({ data }) {
  const palette = paletteOf(data, 12);
  const fonts = fontsOf(data);
  const rows = spacingRows(data, data);
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <div className="vt-stack">
      <section className="vt-card" aria-labelledby="sh-pal">
        <div className="vt-card-head"><h2 id="sh-pal">Palette</h2><p>{palette.length} colours</p></div>
        {palette.length ? (
          <div className="vt-palette">{palette.map((c) => <Swatch key={c.hex} hex={c.hex} role={c.role} size="lg" label={c.hex} />)}</div>
        ) : <p className="vt-note">No colours were captured.</p>}
      </section>
      <section className="vt-card" aria-labelledby="sh-type">
        <div className="vt-card-head"><h2 id="sh-type">Type</h2><p>{data.sizes?.length ? `${data.sizes.length} sizes` : ''}</p></div>
        {fonts.length ? (
          <div className="vt-type-row">
            {fonts.map((f) => (
              <div key={f.family} className="vt-type-specimen">
                <b style={{ fontFamily: `"${f.family}", system-ui, sans-serif` }}>Aa Gg</b>
                <span>{f.family}{f.role ? `, ${f.role.toLowerCase()}` : ''}</span>
              </div>
            ))}
          </div>
        ) : <p className="vt-note">No fonts were captured.</p>}
      </section>
      <section className="vt-card" aria-labelledby="sh-space">
        <div className="vt-card-head"><h2 id="sh-space">Spacing</h2><p>{data.spacing?.base ? `Base unit ${data.spacing.base}px` : ''}</p></div>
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

function TokenExport({ data, host }) {
  const rows = useMemo(() => tokenRows(data), [data]);
  const [copied, copy] = useCopy();
  return (
    <section className="vt-card vt-tone-lime" aria-labelledby="sh-copy">
      <div className="vt-card-head"><h2 id="sh-copy" style={{ color: 'var(--navy)' }}>Copy the tokens</h2><p style={{ color: 'var(--navy)', opacity: .8 }}>{rows.length} tokens</p></div>
      <div className="db-link-row">
        {EXPORT_FORMATS.map((f) => (
          <button key={f.id} type="button" className="vt-btn vt-btn-navy vt-btn-sm" disabled={!rows.length} onClick={() => copy(f.make(rows), f.id)}>
            {copied === f.id ? 'Copied' : f.label}
          </button>
        ))}
      </div>
      <p className="db-sub" style={{ color: 'var(--navy)', marginTop: 12 }}>Read from {host}. Copy as CSS variables, a Tailwind v4 theme or DTCG JSON.</p>
    </section>
  );
}

function Value({ v }) {
  if (isHex(v)) return <span className="vt-pair"><Swatch hex={v} size="sm" /><code>{v}</code></span>;
  return <span className="vt-value">{show(v)}</span>;
}

function Changes({ diff }) {
  const groups = groupChanges(diff.changes);
  const n = countBySeverity(diff.changes);
  if (!groups.length) return <p className="vt-note">Nothing changed between these two reads.</p>;
  return (
    <>
      <div className="vt-chips" style={{ marginBottom: 14 }}>
        {n.major > 0 && <span className="vt-chip vt-sev-major">{n.major} major</span>}
        {n.minor > 0 && <span className="vt-chip vt-sev-minor">{n.minor} minor</span>}
        {n.patch > 0 && <span className="vt-chip vt-sev-patch">{n.patch} patch</span>}
      </div>
      {groups.map((g) => (
        <section key={g.id} className="vt-card" style={{ marginBottom: 18 }} aria-label={g.label}>
          <div className="vt-card-head"><h2>{g.label}</h2><p>{g.changes.length} {g.changes.length === 1 ? 'change' : 'changes'}</p></div>
          {g.changes.map((c) => (
            <div key={`${c.key}:${c.kind}`} className="vt-change">
              <div className="vt-change-name">{labelFor(c)} <span className="vt-chip vt-chip-kind">{describeKind(c.kind)}</span></div>
              <SeverityChip severity={c.severity} />
              <div className="vt-change-flow">
                {c.from != null && <span className={c.kind === 'removed' || c.kind === 'changed' ? 'vt-value-gone' : ''}><Value v={c.from} /></span>}
                {c.from != null && c.to != null && <span className="vt-arrow" aria-label="became" role="img">&rarr;</span>}
                {c.to != null && <Value v={c.to} />}
              </div>
            </div>
          ))}
        </section>
      ))}
    </>
  );
}

function Unavailable({ result }) {
  const dead = result.status === 404;
  return (
    <div className={`vt-empty ${dead ? 'vt-tone-grey' : 'vt-tone-purple'}`}>
      <h2>{dead ? 'This link is not available' : 'Could not load this link'}</h2>
      <p>{dead ? 'It may have been revoked or may have expired. Ask whoever sent it for a new one.' : (result.body?.error || 'Try again in a minute.')}</p>
      <a className="vt-btn vt-btn-navy" href="/">Go to designlang</a>
    </div>
  );
}

export default function ShareView() {
  const [state, setState] = useState({ status: 'loading' });

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get('t') || '';
    if (!isShareToken(token)) { setState({ status: 'done', result: { ok: false, status: 404 } }); return undefined; }
    let live = true;
    loadShare(token).then((result) => { if (live) setState({ status: 'done', result }); });
    return () => { live = false; };
  }, []);

  if (state.status === 'loading') return <div className="vt-skeleton" aria-hidden role="status" />;
  const { result } = state;
  if (!result.ok) return <Unavailable result={result} />;
  const p = result.body;

  const isCompare = p.kind === 'compare';
  const shot = p.snapshot || p.b;
  const host = hostOf(shot?.url || (p.a && p.a.url) || '');
  const title = isCompare ? 'What changed' : p.kind === 'project' ? (p.site || host) : host;

  return (
    <>
      <div className="vt-head">
        <div style={{ minWidth: 0 }}>
          <span className="db-badge">Shared, read-only</span>
          <h1 className="vt-title" style={{ marginTop: 14 }}>{isCompare ? <>What <strong>changed</strong></> : <strong>{title}</strong>}</h1>
          <p className="vt-sub">
            {isCompare
              ? <>{host}, from {formatWhen(p.a.capturedAt)} to {formatWhen(p.b.capturedAt)}</>
              : <>Read on {formatWhen(shot.capturedAt)}{p.kind === 'project' && p.history?.length > 1 ? `, with ${p.history.length} reads in its history` : ''}</>}
            {p.expiresAt ? <> &middot; link expires {new Date(p.expiresAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</> : null}
          </p>
        </div>
        {isCompare && p.diff && <ScoreRing score={p.diff.score} severity={p.diff.severity} />}
      </div>

      {isCompare ? (
        p.diff ? <Changes diff={p.diff} /> : <p className="vt-note">This comparison is not available.</p>
      ) : (
        <div className="vt-layout">
          <div className="vt-stack">
            <TokenExport data={p.snapshot.data} host={host} />
            {p.kind === 'project' && p.history?.length > 1 && (
              <section className="vt-card" aria-labelledby="sh-hist">
                <div className="vt-card-head"><h2 id="sh-hist">History</h2><p>Newest first</p></div>
                <ul className="db-list">
                  {p.history.map((h) => (
                    <li key={h.capturedAt}>
                      <div className="db-row">
                        <div className="db-row-main"><b>{formatWhen(h.capturedAt)}</b></div>
                        <div className="vt-snap-strip" aria-hidden>{paletteOf({ roles: h.roles }, 5).map((c) => <Swatch key={c.hex} hex={c.hex} size="sm" />)}</div>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
          <Specimens data={p.snapshot.data} />
        </div>
      )}

      <div className="db-public-foot">
        <p>Made with designlang. Read any site&apos;s design system, keep every version, see what changed.</p>
        <a className="vt-btn vt-btn-navy" href="/">Try designlang</a>
      </div>
    </>
  );
}
