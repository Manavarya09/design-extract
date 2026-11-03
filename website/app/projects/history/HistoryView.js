'use client';

// The Design Time Machine page. Three faces of one URL, all read in the browser
// from the query string so the page can be exported as one static file:
//   ?id=<job or project id>   your history: timeline, charts, compare, share
//   ?share=<token>            the same, read-only, no sign-in
//   (nothing)                 look up a site, see the cost, start one

import { useCallback, useEffect, useMemo, useState } from 'react';
import { API_BASE, LIVE_API, apiFetch, openPaywall } from '../../../lib/api.js';
import useAccount from '../../components/account/useAccount';
import { ErrorNote, Gate, vaultFetch } from '../vault-ui';
import {
  changeBars, eta, formatDay, formatMonth, pickCapture, prettyFont, readEntries, yearMarkers,
} from '../../../lib/timemachine/view.js';
import { PaletteRibbons, TimeRail, TypeLanes } from './charts';
import './history.css';

const ACTIVE = new Set(['queued', 'running']);

function useQuery() {
  const [q, setQ] = useState(null);
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    setQ({ id: p.get('id') || '', share: p.get('share') || '' });
  }, []);
  return q;
}

async function publicFetch(path) {
  try {
    const res = await fetch(`${API_BASE}${path}`);
    const body = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, body };
  } catch {
    return { ok: false, status: 0, body: { error: 'Could not reach designlang. Check your connection and try again.' } };
  }
}

// Load a history, and keep reloading while it is being read.
function useHistory({ id, share, ready }) {
  const [state, setState] = useState({ status: 'idle', job: null, error: null, code: null });
  const load = useCallback(async () => {
    const res = share ? await publicFetch(`/api/timemachine/share/${encodeURIComponent(share)}`)
      : await vaultFetch(`/api/timemachine?id=${encodeURIComponent(id)}`);
    setState((s) => (res.ok
      ? { status: 'ready', job: res.body.job, error: null, code: null }
      : { status: 'error', job: s.job, error: res.body?.error || 'Something went wrong.', code: res.body?.code || null }));
  }, [id, share]);

  useEffect(() => { if (ready && (id || share)) load(); }, [ready, id, share, load]);
  useEffect(() => {
    if (!ACTIVE.has(state.job?.status)) return undefined;
    const t = setTimeout(load, 5000);
    return () => clearTimeout(t);
  }, [state, load]);
  return { ...state, reload: load };
}

// ---- small parts ------------------------------------------------------------------

function Thumb({ job, share, ts, alt }) {
  const [src, setSrc] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let url;
    let live = true;
    setSrc(null); setFailed(false);
    if (share) {
      setSrc(`${API_BASE}/api/timemachine/share/${encodeURIComponent(share)}/thumb/${ts}`);
      return undefined;
    }
    apiFetch(`/api/timemachine/thumb/${job.id}/${ts}`).then(async (res) => {
      if (!res.ok) { if (live) setFailed(true); return; }
      url = URL.createObjectURL(await res.blob());
      if (live) setSrc(url);
    }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; if (url) URL.revokeObjectURL(url); };
  }, [job.id, share, ts]);

  if (failed) return <div className="tm-thumb tm-thumb-empty">Screenshot not stored</div>;
  if (!src) return <div className="tm-thumb tm-thumb-empty" aria-hidden>Loading</div>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="tm-thumb" src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} />;
}

function Strip({ colors, label }) {
  return (
    <div className="tm-strip" role="img" aria-label={label}>
      {colors.map((c) => <span key={c.hex} style={{ background: c.hex }} title={`${c.hex}${c.role ? `, ${c.role}` : ''}`} />)}
    </div>
  );
}

function ChangeChip({ entry }) {
  if (!entry.diff) return <span className="tm-chip tm-chip-quiet">First capture</span>;
  const { score, severity } = entry.diff;
  const word = severity === 'none' ? 'No visible change' : `Changed ${Math.round(score)} of 100`;
  return <span className={`tm-chip tm-sev-${severity}`}>{word}</span>;
}

function CaptureCard({ entry, job, share, marker, pick, onPick, canPick }) {
  const when = formatMonth(entry.date);
  if (entry.status !== 'ok') {
    return (
      <li className="tm-cell" id={`cap-${entry.ts}`}>
        <div className="tm-year" aria-hidden>{marker || ''}</div>
        <div className="tm-card tm-card-failed">
          <b>{when}</b>
          <p>Could not be read: {entry.error || 'the archive did not return it'}. Its credit was returned.</p>
        </div>
      </li>
    );
  }
  const fonts = entry.type || [];
  const mark = pick === 0 ? 'A' : pick === 1 ? 'B' : null;
  return (
    <li className="tm-cell" id={`cap-${entry.ts}`}>
      <div className="tm-year">{marker || ''}</div>
      <article className={`tm-card ${mark ? 'is-picked' : ''} ${entry.rebrand ? 'is-rebrand' : ''}`} aria-labelledby={`cap-h-${entry.ts}`}>
        <div className="tm-thumb-wrap">
          <Thumb job={job} share={share} ts={entry.ts} alt={`${job.host} home page as it looked in ${when}`} />
          {entry.rebrand && <span className="tm-badge" title={entry.rebrand.reasons?.join('. ')}>Rebrand</span>}
          {mark && <span className="tm-pickmark" aria-hidden>{mark}</span>}
        </div>
        <div className="tm-card-body">
          <h3 id={`cap-h-${entry.ts}`}>{when}</h3>
          <Strip colors={entry.strip || []} label={`Palette in ${when}: ${(entry.strip || []).map((c) => c.hex).join(', ')}`} />
          <p className="tm-fonts">
            {fonts.length ? (
              <>
                <span className="tm-font-main">{prettyFont(fonts[0].family)}</span>
                {fonts[1] && <span className="tm-font-sub">with {prettyFont(fonts[1].family)}</span>}
              </>
            ) : <span className="tm-font-sub">No typeface read</span>}
          </p>
          <div className="tm-chips">
            <ChangeChip entry={entry} />
            {entry.rebrand && <span className="tm-chip tm-chip-rebrand">{entry.rebrand.headline}</span>}
            {entry.quality === 'partial' && <span className="tm-chip tm-chip-quiet" title="The archive kept this page without its stylesheet, so its colours and fonts are not reliable.">Partial copy</span>}
          </div>
          {canPick && (
            <button type="button" className={`tm-pick ${mark ? 'is-on' : ''}`} aria-pressed={!!mark} onClick={() => onPick(entry.ts)}>
              {mark ? `Picked as ${mark}` : 'Pick to compare'}
            </button>
          )}
        </div>
      </article>
    </li>
  );
}

function CompareBar({ job, selection, onClear }) {
  const byTs = new Map((job.timeline || []).map((e) => [e.ts, e]));
  const [a, b] = selection.map((ts) => byTs.get(ts));
  const ready = a?.snapshot_id && b?.snapshot_id;
  const href = ready ? `/projects/diff?id=${encodeURIComponent(job.project_id)}&a=${a.snapshot_id}&b=${b.snapshot_id}` : null;
  return (
    <div className="tm-compare" role="region" aria-label="Compare two captures">
      <p>
        {selection.length === 0 && 'Pick any two captures on the timeline to see exactly what changed between them.'}
        {selection.length === 1 && <>Picked <b>{formatMonth(a.date)}</b>. Pick one more.</>}
        {selection.length === 2 && <>Comparing <b>{formatMonth(a.date)}</b> with <b>{formatMonth(b.date)}</b>.</>}
      </p>
      <div className="tm-compare-actions">
        {selection.length > 0 && <button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" onClick={onClear}>Clear</button>}
        <a className={`vt-btn vt-btn-navy vt-btn-sm ${ready ? '' : 'is-disabled'}`} href={href || undefined} aria-disabled={!ready}>Open the diff</a>
      </div>
    </div>
  );
}

function ShareControl({ job }) {
  const [token, setToken] = useState(job.share_token || null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);
  const link = token && typeof window !== 'undefined' ? `${window.location.origin}/projects/history?share=${token}` : '';

  const toggle = async (revoke) => {
    setBusy(true); setError(null);
    const res = await vaultFetch('/api/timemachine/share', { method: 'POST', body: JSON.stringify({ id: job.id, revoke }) });
    setBusy(false);
    if (!res.ok) { setError(res.body); return; }
    setToken(res.body.token);
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* the field is selectable */ }
  };

  if (job.status !== 'done') return null;
  return (
    <div className="tm-share">
      {!token ? (
        <button type="button" className="vt-btn vt-btn-navy" onClick={() => toggle(false)} disabled={busy}>{busy ? 'Making the link' : 'Get a share link'}</button>
      ) : (
        <>
          <label className="sr-only" htmlFor="tm-link">Read-only link</label>
          <input id="tm-link" className="tm-link" readOnly value={link} onFocus={(e) => e.target.select()} />
          <button type="button" className="vt-btn vt-btn-navy vt-btn-sm" onClick={copy}>{copied ? 'Copied' : 'Copy'}</button>
          <button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" onClick={() => toggle(true)} disabled={busy}>Turn off</button>
        </>
      )}
      {error && <ErrorNote error={error.error} code={error.code} />}
    </div>
  );
}

// ---- the history --------------------------------------------------------------------

function Progress({ job }) {
  const done = new Set((job.timeline || []).map((e) => e.ts));
  const picks = job.picks || [];
  const n = picks.filter((p) => done.has(p.ts)).length;
  const next = picks.find((p) => !done.has(p.ts));
  return (
    <section className="vt-card vt-tone-purple tm-progress" aria-labelledby="tm-prog" aria-live="polite">
      <h2 id="tm-prog" style={{ color: 'var(--navy)' }}>
        {job.status === 'queued' ? 'Waiting for a free worker' : `Reading capture ${Math.min(n + 1, picks.length)} of ${picks.length}`}
      </h2>
      <p className="tm-progress-note">
        {job.status === 'queued' ? 'It starts in a moment.' : `${eta(picks.length - n)} left.`}
        {' '}You can close this page. The history is kept in your Vault when it is done.
      </p>
      <ol className="tm-steps" aria-label="Captures">
        {picks.map((p) => {
          const state = done.has(p.ts) ? 'done' : next?.ts === p.ts && job.status === 'running' ? 'active' : 'wait';
          return (
            <li key={p.ts} className={`tm-step is-${state}`}>
              <i aria-hidden />
              <span>{formatMonth(p.date)}</span>
              <span className="sr-only">{state === 'done' ? ' read' : state === 'active' ? ' reading now' : ' waiting'}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Hero({ job, entries, children }) {
  const s = job.summary || {};
  const bars = changeBars(entries);
  const max = Math.max(...bars.map((b) => b.score || 0), 1);
  const year = (d) => (d ? d.slice(0, 4) : '');
  return (
    <section className="tm-hero" aria-labelledby="tm-title">
      <div className="vt-card vt-tone-purple tm-hero-main">
        <p className="tm-eyebrow">Design Time Machine</p>
        <h1 id="tm-title" className="vt-title">How <strong>{job.host}</strong> has looked</h1>
        <p className="vt-sub" style={{ color: 'var(--navy)', opacity: 0.8 }}>
          {s.captures ? `${s.captures} captures from the Internet Archive, ${year(s.first)} to ${year(s.last)}.` : 'Waiting for the first capture.'}
          {s.rebrands ? ` ${s.rebrands} ${s.rebrands === 1 ? 'rebrand' : 'rebrands'} along the way.` : s.captures ? ' No rebrand in this stretch.' : ''}
        </p>
        {children}
      </div>
      <div className="vt-card vt-tone-lime tm-hero-side">
        <div className="tm-big"><strong>{s.rebrands ?? 0}</strong><span>{s.rebrands === 1 ? 'rebrand' : 'rebrands'}</span></div>
        <div className="tm-bars" role="img" aria-label={`How much changed between captures: ${bars.map((b) => `${year(b.date)} ${b.score == null ? 'first' : Math.round(b.score)}`).join(', ')}`}>
          {bars.map((b) => (
            <div key={b.ts} className={`tm-bar ${b.rebrand ? 'is-rebrand' : ''}`}>
              <i style={{ height: `${b.score == null ? 4 : Math.max(6, (b.score / max) * 100)}%` }} />
              <span>{year(b.date)}</span>
            </div>
          ))}
        </div>
        <p className="tm-bars-note">Change from the capture before</p>
      </div>
      <div className="tm-stats">
        <div className="vt-card"><strong>{s.years ?? 0}</strong><span>years covered</span></div>
        <div className="vt-card"><strong>{s.typefaces ?? 0}</strong><span>typefaces seen</span></div>
        <div className="vt-card"><strong>{s.average_change ?? 0}</strong><span>average change, of 100</span></div>
      </div>
    </section>
  );
}

function DataTables({ entries }) {
  return (
    <details className="tm-data">
      <summary>Show the numbers behind the charts</summary>
      <div className="tm-table-wrap">
        <table>
          <caption className="sr-only">Brand colour and typefaces for each capture</caption>
          <thead><tr><th scope="col">Capture</th><th scope="col">Brand colour</th><th scope="col">Heading font</th><th scope="col">Body font</th><th scope="col">Change</th></tr></thead>
          <tbody>
            {entries.map((e) => (
              <tr key={e.ts}>
                <th scope="row">{formatMonth(e.date)}</th>
                <td>{e.roles?.primary || 'none'}</td>
                <td>{prettyFont(e.roles?.fontHeading) || 'none'}</td>
                <td>{prettyFont(e.roles?.fontBody) || 'none'}</td>
                <td>{e.diff ? `${Math.round(e.diff.score)} of 100` : 'first capture'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

function RebrandMoments({ job, entries, canCompare }) {
  const byTs = new Map(entries.map((e) => [e.ts, e]));
  const list = job.rebrands || [];
  if (!list.length) return null;
  return (
    <section className="vt-card vt-tone-lime tm-moments" aria-labelledby="tm-moments">
      <div className="vt-card-head"><h2 id="tm-moments" style={{ color: 'var(--navy)' }}>Rebrand moments</h2><p style={{ color: 'var(--navy)', opacity: 0.7 }}>Where the look took a real turn</p></div>
      <ul className="tm-moment-list">
        {list.map((r) => {
          const after = byTs.get(r.ts);
          const before = byTs.get(r.from);
          if (!after || !before) return null;
          const href = canCompare && before.snapshot_id && after.snapshot_id
            ? `/projects/diff?id=${encodeURIComponent(job.project_id)}&a=${before.snapshot_id}&b=${after.snapshot_id}` : null;
          return (
            <li key={r.ts} className="tm-moment">
              <div className="tm-moment-head">
                <span className="tm-badge tm-badge-flat">Rebrand</span>
                <h3>{r.headline}</h3>
                <span className="tm-moment-when">{formatMonth(before.date)} to {formatMonth(after.date)}</span>
              </div>
              <div className="tm-moment-strips">
                <Strip colors={before.strip || []} label={`Palette before: ${(before.strip || []).map((c) => c.hex).join(', ')}`} />
                <svg width="22" height="22" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-label="became" role="img"><path d="M4 10h12M11 5l5 5-5 5" /></svg>
                <Strip colors={after.strip || []} label={`Palette after: ${(after.strip || []).map((c) => c.hex).join(', ')}`} />
              </div>
              <ul className="tm-reasons">{r.reasons.map((x) => <li key={x}>{x}</li>)}</ul>
              {href && <a className="vt-btn vt-btn-navy vt-btn-sm" href={href}>See what changed</a>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function HistoryBody({ job, share }) {
  const [selection, setSelection] = useState([]);
  const entries = useMemo(() => readEntries(job.timeline), [job.timeline]);
  const markers = useMemo(() => yearMarkers(job.timeline), [job.timeline]);
  const canCompare = !share;
  const pick = (ts) => setSelection((s) => pickCapture(s, ts));
  const scrollTo = (ts) => {
    document.getElementById(`cap-${ts}`)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
  };
  const railPick = (ts) => { if (canCompare) pick(ts); scrollTo(ts); };
  const rowsBefore = (job.timeline || []);

  return (
    <>
      <Hero job={job} entries={entries}>
        {!share && <ShareControl job={job} />}
      </Hero>

      {job.status === 'failed' && (
        <p className="vt-error" role="alert">{job.error || 'This history could not be read.'}</p>
      )}

      {entries.length > 0 && (
        <>
          <section className="vt-card tm-timeline" aria-labelledby="tm-tl">
            <div className="vt-card-head">
              <h2 id="tm-tl">Timeline</h2>
              <p>{canCompare ? 'Scroll sideways. Pick two captures to compare.' : 'Scroll sideways to move through the years.'}</p>
            </div>
            <TimeRail entries={job.timeline} selected={selection} onPick={railPick} />
            <ol className="tm-track" tabIndex={0} aria-label={`Captures of ${job.host}, oldest first`}>
              {rowsBefore.map((e) => (
                <CaptureCard
                  key={e.ts} entry={e} job={job} share={share} marker={markers[e.ts]}
                  pick={selection.indexOf(e.ts)} onPick={pick} canPick={canCompare && !!e.snapshot_id}
                />
              ))}
            </ol>
            {canCompare && <CompareBar job={job} selection={selection} onClear={() => setSelection([])} />}
          </section>

          <RebrandMoments job={job} entries={entries} canCompare={canCompare} />

          <section className="vt-card tm-chart-card" aria-labelledby="tm-pal-h">
            <div className="vt-card-head"><h2 id="tm-pal-h">Palette over time</h2><p>Taller blocks are colours the page uses more. Ribbons follow a colour as it drifts.</p></div>
            <div className="tm-scroll"><PaletteRibbons entries={job.timeline} onPick={canCompare ? railPick : undefined} /></div>
          </section>

          <section className="vt-card tm-chart-card" aria-labelledby="tm-type-h">
            <div className="vt-card-head"><h2 id="tm-type-h">Type over time</h2><p>One row per typeface. <span className="tm-key tm-key-h">Heading</span> <span className="tm-key tm-key-b">Body</span> <span className="tm-key tm-key-s">Supporting</span></p></div>
            <div className="tm-scroll"><TypeLanes entries={job.timeline} /></div>
          </section>

          <DataTables entries={entries} />
        </>
      )}

      <p className="tm-source">
        Captures come from the Internet Archive&apos;s Wayback Machine, read as {job.host} looked on the day each one was saved.
        Old copies can miss stylesheets or images, so a capture marked partial is left out of rebrand detection.
      </p>
    </>
  );
}

// ---- start one -----------------------------------------------------------------------

const COUNTS = [6, 8, 12, 16, 20];

function StartPanel() {
  const [url, setUrl] = useState('');
  const [max, setMax] = useState(12);
  const [from, setFrom] = useState('');
  const [plan, setPlan] = useState(null);
  const [kept, setKept] = useState([]);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const [usage, setUsage] = useState(null);

  useEffect(() => {
    vaultFetch('/api/account/usage').then((r) => { if (r.ok) setUsage(r.body); });
  }, []);

  const body = (extra = {}) => JSON.stringify({ url, max, ...(from ? { from: Number(from) } : {}), ...extra });

  const lookup = async (e) => {
    e?.preventDefault();
    setBusy('Looking in the archive'); setError(null); setPlan(null);
    const res = await vaultFetch('/api/timemachine/plan', { method: 'POST', body: body() });
    setBusy(null);
    if (!res.ok) { setError(res.body); return; }
    setPlan(res.body);
    setKept(res.body.picks.map((p) => p.ts));
  };

  const start = async () => {
    setBusy('Starting'); setError(null);
    const res = await vaultFetch('/api/timemachine', { method: 'POST', body: body({ timestamps: kept }) });
    if (!res.ok) {
      setBusy(null);
      setError(res.body);
      if (res.body?.code === 'subscribe' || res.body?.code === 'quota') openPaywall(res.body.code);
      return;
    }
    window.location.assign(`/projects/history?id=${encodeURIComponent(res.body.id)}`);
  };

  const toggle = (ts) => setKept((k) => (k.includes(ts) ? k.filter((t) => t !== ts) : [...k, ts]));
  const left = usage && usage.limit != null ? Math.max(usage.limit - usage.used, 0) : null;
  const cost = kept.length;
  const short = left != null && usage.plan !== 'free' && cost > left;

  if (!LIVE_API) {
    return <div className="vt-empty vt-tone-grey"><h2>Live features are paused here</h2><p>The Time Machine runs on the full site. Open designlang.app to use it.</p></div>;
  }

  return (
    <>
      <section className="vt-card vt-tone-purple tm-start" aria-labelledby="tm-start">
        <p className="tm-eyebrow">Design Time Machine</p>
        <h1 id="tm-start" className="vt-title">See how a site&apos;s design <strong>evolved</strong></h1>
        <p className="vt-sub" style={{ color: 'var(--navy)', opacity: 0.8 }}>
          designlang reads a site&apos;s past from the Internet Archive, one capture a quarter or a year, and shows the palette, the typefaces and every rebrand in between.
        </p>
        <form className="vt-form" onSubmit={lookup} aria-busy={!!busy} style={{ marginTop: 22 }}>
          <label className="sr-only" htmlFor="tm-url">Site address</label>
          <input id="tm-url" className="vt-input" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="stripe.com" inputMode="url" autoComplete="off" spellCheck={false} required />
          <button type="submit" className="vt-btn vt-btn-navy" disabled={!!busy || !url.trim()}>{busy || 'Look it up'}</button>
        </form>
        <div className="tm-options">
          <label className="vt-field">Captures
            <select className="vt-select" value={max} onChange={(e) => setMax(Number(e.target.value))}>
              {COUNTS.map((n) => <option key={n} value={n}>Up to {n}</option>)}
            </select>
          </label>
          <label className="vt-field">Start from year (optional)
            <input className="vt-input" style={{ minHeight: 44, flex: 'none' }} value={from} onChange={(e) => setFrom(e.target.value.replace(/\D/g, '').slice(0, 4))} placeholder="2012" inputMode="numeric" />
          </label>
        </div>
        {error && <ErrorNote error={error.error} code={error.code} />}
      </section>

      {plan && (
        <section className="vt-card tm-plan" aria-labelledby="tm-plan">
          <div className="vt-card-head">
            <h2 id="tm-plan">{plan.host}</h2>
            <p>{plan.total} archived months, {formatDay(plan.first)} to {formatDay(plan.last)}</p>
          </div>
          <p className="tm-plan-line">
            Reading <b>{cost}</b> of them, about one {plan.cadence === 'quarter' ? 'a quarter' : plan.cadence === 'half' ? 'every six months' : 'a year'}. Tap a date to leave it out.
          </p>
          <ul className="tm-chips-pick">
            {plan.picks.map((p) => (
              <li key={p.ts}>
                <button type="button" className={`tm-datechip ${kept.includes(p.ts) ? 'is-on' : ''}`} aria-pressed={kept.includes(p.ts)} onClick={() => toggle(p.ts)}>{formatMonth(p.date)}</button>
              </li>
            ))}
          </ul>
          <div className="tm-cost">
            <div>
              <strong>{cost} {cost === 1 ? 'credit' : 'credits'}</strong>
              <span>1 per capture{left != null ? `. You have ${left} left${usage.resetsAt ? ' this month' : ''}.` : '.'} Captures the archive cannot give are returned.</span>
            </div>
            <button type="button" className="vt-btn vt-btn-navy" onClick={start} disabled={!!busy || cost < 2 || short}>
              {busy === 'Starting' ? 'Starting' : `Read ${cost} captures`}
            </button>
          </div>
          {cost < 2 && <p className="vt-note">Keep at least two dates.</p>}
          {short && <p className="vt-error" role="alert">That is more than the credits you have left. Leave some dates out. <a href="/pricing">See plans</a>.</p>}
          {!plan.pro && <p className="vt-note">The Time Machine is part of Pro. <a href="/pricing" style={{ textDecoration: 'underline' }}>See plans</a>.</p>}
        </section>
      )}
    </>
  );
}

function PastHistories() {
  const [rows, setRows] = useState(null);
  useEffect(() => { vaultFetch('/api/timemachine').then((r) => setRows(r.ok ? r.body.jobs : [])); }, []);
  if (!rows?.length) return null;
  return (
    <section aria-labelledby="tm-past" style={{ marginTop: 28 }}>
      <h2 id="tm-past" className="tm-h2">Your histories</h2>
      <div className="vt-grid">
        {rows.map((j, i) => (
          <a key={j.id} className={`vt-project ${['vt-tone-lime', 'vt-tone-purple', 'vt-tone-grey'][i % 3]}`} href={`/projects/history?id=${j.id}`}>
            <h3>{j.host}</h3>
            <span className="vt-meta">
              {j.status === 'done' ? `${j.summary?.captures || 0} captures, ${j.summary?.rebrands || 0} rebrands`
                : j.status === 'failed' ? 'Could not be read' : `Reading, ${j.done_count} of ${j.credits}`}
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}

// ---- the page --------------------------------------------------------------------------

export default function HistoryView() {
  const q = useQuery();
  const account = useAccount();
  const share = q?.share || '';
  const id = q?.id || '';
  const signedGate = !account.enabled && !account.loading ? 'disabled' : account.loading ? 'loading' : !account.user ? 'signed-out' : null;
  const ready = !!q && (share ? true : !signedGate);
  const { status, job, error, code } = useHistory({ id, share, ready });

  if (!q) return <div className="vt-skeleton" aria-hidden />;

  if (share) {
    return (
      <>
        <p className="tm-share-top"><a href="/">designlang</a> <span>Read-only history</span></p>
        {status === 'error' && !job && <div className="vt-empty vt-tone-grey"><h2>This link does not work</h2><p>{error}</p><a className="vt-btn vt-btn-navy" href="/">Go to designlang</a></div>}
        {(status === 'idle' || status === 'loading') && !job && <div className="vt-skeleton" aria-hidden />}
        {job && <HistoryBody job={job} share={share} />}
        {job && (
          <section className="vt-card vt-tone-lime tm-cta" aria-labelledby="tm-cta">
            <h2 id="tm-cta" style={{ color: 'var(--navy)' }}>Read any site&apos;s past</h2>
            <p>Run the Design Time Machine on your own site, a client&apos;s or a competitor&apos;s with designlang Pro.</p>
            <a className="vt-btn vt-btn-navy" href="/projects/history">Try it</a>
          </section>
        )}
      </>
    );
  }

  return (
    <>
      {id ? <a href="/projects/history" className="vt-crumb">&larr; Time Machine</a> : <a href="/projects" className="vt-crumb">&larr; All projects</a>}
      <Gate gate={signedGate} what="the Time Machine" />
      {!signedGate && !id && (<><StartPanel /><PastHistories /></>)}
      {!signedGate && id && status === 'error' && !job && <ErrorNote error={error} code={code} />}
      {!signedGate && id && (status === 'idle' || status === 'loading') && !job && <div className="vt-skeleton" aria-hidden />}
      {!signedGate && job && (
        <>
          {ACTIVE.has(job.status) && <Progress job={job} />}
          <HistoryBody job={job} share="" />
          {job.project_id && (
            <p className="tm-source"><a href={`/projects/view?id=${encodeURIComponent(job.project_id)}`} style={{ textDecoration: 'underline' }}>Open the Vault project</a> to export tokens for any of these captures.</p>
          )}
        </>
      )}
    </>
  );
}
