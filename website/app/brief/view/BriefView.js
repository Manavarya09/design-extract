'use client';

// The weekly brief as a page: /brief/<id>. Members of the workspace can read
// it signed in; anyone can when its share link is on. Agency briefs carry the
// agency's name, logo and colours instead of designlang's.

import { useEffect, useState } from 'react';
import { apiFetch } from '../../../lib/api.js';
import { CATEGORY_LABEL, SEVERITY_LABEL, briefIdFromLocation, hostOf, weekRange } from '../../../lib/intel/view.js';

function Shots({ item }) {
  const u = item.shot_urls || {};
  if (!u.before && !u.after) return <div className="br-noshot">No screenshot for this kind of change: it was read from the page text and the sitemap.</div>;
  return (
    <div className="br-shots">
      <figure className="br-shot"><figcaption>Before</figcaption>{u.before ? <img src={u.before} alt={`${item.competitor.name} before`} loading="lazy" /> : <div className="br-noshot">Not captured</div>}</figure>
      <figure className="br-shot"><figcaption>After</figcaption>{u.after ? <img src={u.after} alt={`${item.competitor.name} after`} loading="lazy" /> : <div className="br-noshot">Not captured</div>}</figure>
    </div>
  );
}

export function Brief({ brief, canShare = false, isPublic = false, onShare = null }) {
  const b = brief.branding;
  const accent = b?.accent_color || null;
  return (
    <div className="in-page">
      <header className="br-head" style={b?.primary_color ? { background: b.primary_color } : undefined}>
        <div className="br-brand">
          {b?.name ? (b.logo ? <img src={b.logo} alt={b.name} /> : <span>{b.name}</span>) : <span className="br-mark">design<span>lang</span> Market Intel</span>}
          <span className="in-chip" style={{ background: 'rgba(255,255,255,0.14)', color: '#fff' }}>{brief.watchlist.name} · {weekRange(brief.period)}</span>
        </div>
        <h1 className="in-title">What changed in your market <strong>this week</strong></h1>
        <p className="in-sub">{brief.stats.changes} confirmed change{brief.stats.changes === 1 ? '' : 's'} across {brief.stats.competitors} competitor{brief.stats.competitors === 1 ? '' : 's'}{brief.stats.high ? `, ${brief.stats.high} high severity` : ''}. Every line below names a change measured on their site and seen on three separate checks.</p>
        {canShare && onShare && (
          <div className="br-share">
            <button type="button" className="in-btn in-btn-sm" style={accent ? { background: accent } : undefined} onClick={() => onShare(!isPublic)}>{isPublic ? 'Turn off the share link' : 'Share by link'}</button>
            {isPublic && <span className="in-muted" style={{ color: 'rgba(255,255,255,0.8)' }}>Anyone with this address can read it.</span>}
          </div>
        )}
      </header>

      <div className="in-bento">
        <section className="in-card in-lime span-8" aria-label="Market trend">
          <p className="in-eyebrow" style={{ color: 'var(--navy)', margin: 0 }}>Market trend</p>
          {brief.trends.length ? brief.trends.slice(0, 3).map((t) => <p key={t.id} className="in-trend">{t.text}</p>) : <p className="in-trend">Not enough history yet for a trend line.</p>}
        </section>
        <section className="in-card in-navy span-4" aria-label="This week in numbers">
          <div className="in-stats">
            <div className="in-stat"><strong>{brief.stats.changes}</strong><span>changes</span></div>
            <div className="in-stat"><strong>{brief.stats.high}</strong><span>high</span></div>
            <div className="in-stat"><strong>{brief.stats.pricing}</strong><span>pricing</span></div>
            <div className="in-stat"><strong>{brief.stats.launches}</strong><span>launches</span></div>
          </div>
        </section>
      </div>

      <section className="br-lead" aria-label="The biggest changes">
        {brief.lead.length === 0 && <div className="in-card"><p className="in-trend">Nothing important moved this week.</p></div>}
        {brief.lead.map((item, i) => (
          <article key={item.change_id} className="br-item">
            <div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <span className="br-item-n">{i + 1}</span>
                <span className={`in-chip in-chip-${item.severity}`}>{SEVERITY_LABEL[item.severity]}</span>
                <span className="in-chip">{CATEGORY_LABEL[item.category]}</span>
                <span className="in-muted">{item.competitor.name}</span>
              </div>
              <h3>{item.what}</h3>
              {item.why && <p>{item.why}</p>}
              <p className="in-muted" style={{ marginTop: 10 }}>Confidence {Math.round((item.confidence || 0) * 100)}%{item.url ? ` · ${hostOf(item.url)}${(() => { try { return new URL(item.url).pathname; } catch { return ''; } })()}` : ''}</p>
            </div>
            <Shots item={item} />
          </article>
        ))}
      </section>

      <div className="in-bento">
        {brief.sections.map((s) => (
          <section key={s.competitor.id} className={`in-card br-section span-6${s.competitor.own ? ' in-lime-soft' : ''}`}>
            <div className="in-card-head"><h2>{s.competitor.name}{s.competitor.own ? ' (your site)' : ''}</h2><p>{s.competitor.host}</p></div>
            {s.changes.length ? (
              <ul>{s.changes.map((c) => <li key={c.change_id}><span className={`in-chip in-chip-${c.severity}`}>{SEVERITY_LABEL[c.severity]}</span><span>{c.line}</span></li>)}</ul>
            ) : <p className="in-muted">No confirmed changes this week.</p>}
            {s.more > 0 && <p className="in-muted">and {s.more} more</p>}
          </section>
        ))}
      </div>
      <p className="br-foot">{[b?.footer, !b?.name || b.show_credit ? 'Made with designlang Market Intel' : null].filter(Boolean).join(' · ')}</p>
    </div>
  );
}

export default function BriefView() {
  const [state, setState] = useState({ status: 'loading' });
  useEffect(() => {
    const id = briefIdFromLocation(window.location);
    if (!id) { setState({ status: 'error', error: 'That is not a brief address.' }); return; }
    (async () => {
      const res = await apiFetch(`/api/intel/briefs/${id}`).catch(() => null);
      const body = await res?.json().catch(() => null);
      if (!res?.ok) { setState({ status: 'error', error: body?.error || 'That brief was not found.' }); return; }
      setState({ status: 'ready', id, ...body });
    })();
  }, []);
  const share = async (on) => {
    const res = await apiFetch(`/api/intel/briefs/${state.id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ public: on }) });
    if (res.ok) setState((s) => ({ ...s, public: on }));
  };
  if (state.status === 'loading') return <div className="in-page"><div className="in-skel" /><div className="in-skel" /></div>;
  if (state.status === 'error') return <div className="in-page"><a className="in-crumb" href="/intel">← Market Intel</a><p className="in-error" role="alert">{state.error}</p></div>;
  return <Brief brief={state.brief} canShare={state.can_share} isPublic={state.public} onShare={share} />;
}
