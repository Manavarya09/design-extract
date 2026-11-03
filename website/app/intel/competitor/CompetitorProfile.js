'use client';

// /intel/competitor?id=<id>: one competitor. A timeline of every confirmed
// change, their Time Machine history (when one was run), the current stack,
// the pricing history table and the design DNA card. The id is read in the
// browser so the page stays a static export.

import { useEffect, useState } from 'react';
import { Gate, useVaultData } from '../../projects/vault-ui';
import { CATEGORY_LABEL, STATUS_LABEL, ago, dayMonth, monogram } from '../../../lib/intel/view.js';
import '../intel.css';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const prettyFont = (f) => (f ? String(f).replace(/\b\w/g, (c) => c.toUpperCase()) : '—');

function Dna({ dna }) {
  if (!dna) return <p className="in-muted">The design DNA appears after the first check.</p>;
  return (
    <>
      <div className="in-swatches">
        {dna.palette.map((hex) => <span key={hex} className="in-swatch"><i style={{ background: hex }} />{hex}</span>)}
      </div>
      <dl className="in-dl">
        <dt>Type</dt><dd>{prettyFont(dna.type.heading)}{dna.type.body && dna.type.body !== dna.type.heading ? ` / ${prettyFont(dna.type.body)}` : ''}</dd>
        <dt>Hero</dt><dd>{dna.dark == null ? '—' : dna.dark ? 'Dark' : 'Light'}</dd>
        <dt>Shape</dt><dd>{dna.shape.button != null ? `${dna.shape.button}px buttons` : '—'}{dna.shape.radii?.length ? `, radii ${dna.shape.radii.join(' / ')}px` : ''}</dd>
        <dt>Voice</dt><dd>{dna.voice.case || '—'}{dna.voice.headline_words ? `, ${dna.voice.headline_words}-word headline` : ''}{dna.voice.motion ? `, ${dna.voice.motion}` : ''}</dd>
        {dna.voice.ctas?.length > 0 && <><dt>CTAs</dt><dd>{dna.voice.ctas.map((c) => `“${c}”`).join(', ')}</dd></>}
      </dl>
    </>
  );
}

function Pricing({ rows }) {
  if (!rows?.length) return <p className="in-muted">No pricing table found on their pricing page yet.</p>;
  const names = [...new Set(rows.flatMap((r) => r.plans.map((p) => p.name)))];
  return (
    <div className="in-table-wrap">
      <table className="in-table">
        <thead><tr><th>Since</th>{names.map((n) => <th key={n}>{n}</th>)}</tr></thead>
        <tbody>
          {[...rows].reverse().map((r) => (
            <tr key={r.at}><td>{dayMonth(r.at)}</td>{names.map((n) => <td key={n}>{r.plans.find((p) => p.name === n)?.price || '—'}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TimeMachine({ tm, host }) {
  if (!tm) {
    return (
      <>
        <p className="in-muted">See how their brand moved since 2019, read from the Internet Archive.</p>
        <div><a className="in-btn in-btn-quiet in-btn-sm" href={`/history?url=${encodeURIComponent(host)}`}>Run a Time Machine history</a></div>
      </>
    );
  }
  return (
    <div className="in-strip" role="list">
      {tm.points.map((p) => (
        <div key={p.date} className="in-strip-point" role="listitem">
          <div aria-hidden="true">{(p.colors.length ? p.colors : ['#eee']).slice(0, 5).map((c, i) => <i key={i} style={{ background: c }} />)}</div>
          <span>{p.date.slice(0, 4)}</span>
          <span>{prettyFont(p.font)}</span>
        </div>
      ))}
    </div>
  );
}

export default function CompetitorProfile() {
  const [id, setId] = useState(undefined);
  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get('id') || '';
    setId(UUID.test(v) ? v : null);
  }, []);
  const { gate, status, data, error } = useVaultData(id ? `/api/intel/competitors/${id}` : null);
  if (id === null) return <div className="in-page"><a className="in-crumb" href="/intel">← Market Intel</a><p className="in-error">That is not a competitor address.</p></div>;
  const c = data?.competitor;
  const st = c ? STATUS_LABEL[c.status] || STATUS_LABEL.active : null;
  return (
    <div className="in-page">
      <a className="in-crumb" href="/intel">← {data?.watchlist?.name || 'Market Intel'}</a>
      <Gate gate={gate} what="this competitor" />
      {status === 'error' && <p className="in-error">{error}</p>}
      {c && (
        <>
          <header className="in-head">
            <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
              <span className="in-mono" style={{ width: 64, height: 64, fontSize: 22, borderRadius: 20 }} aria-hidden="true">{monogram(c.name)}</span>
              <div>
                <h1 className="in-title" style={{ fontSize: 'clamp(30px, 4.6vw, 52px)' }}><strong>{c.name}</strong></h1>
                <p className="in-muted">{c.host} · {c.last_checked_at ? `checked ${ago(c.last_checked_at)}` : 'first check queued'} · <span className={`in-chip in-chip-${st.tone}`}>{st.label}</span></p>
              </div>
            </div>
          </header>
          {data.headline && <p className="in-trend" style={{ margin: 0 }}>“{data.headline}”</p>}
          <div className="in-bento">
            <section className="in-card in-purple span-5" aria-labelledby="dna-h"><div className="in-card-head"><h2 id="dna-h">Design DNA</h2><p>{data.captured_at ? `as of ${dayMonth(data.captured_at)}` : ''}</p></div><Dna dna={data.dna} /></section>
            <section className="in-card span-7" aria-labelledby="price-h"><div className="in-card-head"><h2 id="price-h">Pricing history</h2><p>From their pricing page, parsed into plans</p></div><Pricing rows={data.pricing} /></section>
            <section className="in-card in-lime-soft span-8" aria-labelledby="tm-h"><div className="in-card-head"><h2 id="tm-h">Brand since 2019</h2><p>Time Machine</p></div><TimeMachine tm={data.timemachine} host={c.host} /></section>
            <section className="in-card in-navy span-4" aria-labelledby="stack-h">
              <div className="in-card-head"><h2 id="stack-h">Current stack</h2><p>Stack X-ray</p></div>
              <div className="in-stack">{(data.dna?.stack || []).length ? data.dna.stack.map((s) => <span key={s.id} className="in-chip in-chip-ok">{s.id}{s.version ? ` ${s.version}` : ''}</span>) : <span className="in-muted">Read on the next full check.</span>}</div>
              <p className="in-muted">Watching {c.pages.length} pages: {c.pages.map((p) => p.kind).join(', ')}.</p>
            </section>
            <section className="in-card span-12" aria-labelledby="tl-h">
              <div className="in-card-head"><h2 id="tl-h">Timeline</h2><p>{data.timeline.length} confirmed changes</p></div>
              {data.timeline.length ? (
                <ol className="in-timeline">
                  {data.timeline.map((x) => (
                    <li key={x.id}>
                      <time dateTime={x.confirmed_at}>{dayMonth(x.confirmed_at)}</time>
                      <span className={`in-dot in-dot-${x.severity}`} aria-hidden="true" />
                      <div><b>{x.line}</b><div className="in-muted">{CATEGORY_LABEL[x.category]} · {x.severity} · seen on {x.confirmations + 1} checks</div></div>
                    </li>
                  ))}
                </ol>
              ) : <p className="in-muted">Nothing confirmed yet. Changes show here once three checks agree.</p>}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
