'use client';

// /intel: Market Intel's home. Your watchlists, this week's brief, the feed
// of confirmed changes with filters, and a card per competitor that opens its
// profile. Data: /api/intel/watchlists, /api/intel/watchlists/:id, /api/intel/feed.

import { useEffect, useMemo, useState } from 'react';
import { Gate, useVaultData, vaultFetch } from '../projects/vault-ui';
import { CATEGORY_LABEL, KIND_LABEL, STATUS_LABEL, ago, monogram, pct } from '../../lib/intel/view.js';
import './intel.css';

const CATEGORIES = ['pricing', 'launch', 'content', 'design', 'tech'];

function Chip({ tone, children }) {
  return <span className={`in-chip in-chip-${tone}`}>{children}</span>;
}

function CreateWatchlist({ onCreated, limits }) {
  const [name, setName] = useState('');
  const [own, setOwn] = useState('');
  const [list, setList] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const cap = Object.values(limits || {}).reduce((m, l) => Math.max(m, l?.competitors || 0), 0);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const competitors = list.split(/[\s,]+/).map((x) => x.trim()).filter(Boolean);
    const res = await vaultFetch('/api/intel/watchlists', { method: 'POST', body: JSON.stringify({ name: name.trim() || 'My market', own: own.trim() || null, competitors }) });
    setBusy(false);
    if (!res.ok) { setError(res.body?.error || 'Could not make the watchlist.'); return; }
    onCreated(res.body.id);
  };
  return (
    <form className="in-card in-form span-7" onSubmit={submit} aria-busy={busy}>
      <div className="in-card-head"><h2>Start a watchlist</h2><p>{cap ? `Your plan watches up to ${cap} competitors` : 'Market Intel is on Pro, Team and Agency'}</p></div>
      <div className="in-field"><label htmlFor="in-name">Name</label><input id="in-name" className="in-input" maxLength={60} placeholder="Dev tools" value={name} onChange={(e) => setName(e.target.value)} /></div>
      <div className="in-field"><label htmlFor="in-own">Your site (optional, free)</label><input id="in-own" className="in-input" inputMode="url" placeholder="yourcompany.com" value={own} onChange={(e) => setOwn(e.target.value)} /></div>
      <div className="in-field"><label htmlFor="in-list">Competitors, one per line</label><textarea id="in-list" className="in-textarea" placeholder={'linear.app\nvercel.com\nnotion.so'} value={list} onChange={(e) => setList(e.target.value)} required /></div>
      {error && <p className="in-error" role="alert">{error}</p>}
      <div><button className="in-btn" disabled={busy}>{busy ? 'Finding their key pages…' : 'Start watching'}</button></div>
    </form>
  );
}

function AddSite({ watchlistId, onAdded }) {
  const [url, setUrl] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const add = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await vaultFetch(`/api/intel/watchlists/${watchlistId}/sites`, { method: 'POST', body: JSON.stringify({ url }) });
    setBusy(false);
    if (!res.ok) { setError(res.body?.error || 'Could not add it.'); return; }
    setUrl('');
    onAdded();
  };
  return (
    <form className="in-form" onSubmit={add}>
      <div className="in-field"><label htmlFor="in-add">Add a competitor</label>
        <div style={{ display: 'flex', gap: 8 }}>
          <input id="in-add" className="in-input" inputMode="url" placeholder="rival.com" value={url} onChange={(e) => setUrl(e.target.value)} required />
          <button className="in-btn in-btn-sm in-btn-navy" disabled={busy}>Add</button>
        </div>
      </div>
      {error && <p className="in-error" role="alert">{error}</p>}
    </form>
  );
}

function BriefCard({ brief }) {
  if (!brief) {
    return (
      <section className="in-card in-purple span-7">
        <div className="in-card-head"><h2>This week&apos;s brief</h2><p>Every Monday</p></div>
        <p className="in-trend">Your first brief lands on the Monday after a week of checks.</p>
        <p className="in-muted">Each competitor is captured daily. A change counts only after two more checks see it, so A/B tests, rotating testimonials and cookie banners never reach you.</p>
      </section>
    );
  }
  return (
    <section className="in-card in-purple span-7" aria-labelledby="in-brief-h">
      <div className="in-card-head"><h2 id="in-brief-h">What changed in your market this week</h2><p>{ago(brief.created_at)}</p></div>
      <ol className="in-brief-lead">
        {(brief.data?.lead || []).slice(0, 3).map((l) => (
          <li key={l.change_id}><div><b>{l.what}</b><span>{l.competitor.name} · {CATEGORY_LABEL[l.category]}</span></div></li>
        ))}
      </ol>
      <div><a className="in-btn in-btn-navy" href={`/brief/${brief.id}`}>Open the brief</a></div>
    </section>
  );
}

function Feed({ watchlistId, sites }) {
  const [category, setCategory] = useState(null);
  const [severity, setSeverity] = useState('');
  const [competitor, setCompetitor] = useState('');
  const q = new URLSearchParams({ watchlist: watchlistId, ...(category && { category }), ...(severity && { severity }), ...(competitor && { competitor }) });
  const { status, data, error } = useVaultData(`/api/intel/feed?${q}`);
  return (
    <section className="in-card span-12" aria-labelledby="in-feed-h">
      <div className="in-card-head"><h2 id="in-feed-h">Every confirmed change</h2><p>Seen on three separate checks before it shows here</p></div>
      <div className="in-filters">
        <button type="button" className="in-tab" aria-pressed={!category} onClick={() => setCategory(null)}>All</button>
        {CATEGORIES.map((c) => <button key={c} type="button" className="in-tab" aria-pressed={category === c} onClick={() => setCategory(c)}>{CATEGORY_LABEL[c]}</button>)}
        <select className="in-select" aria-label="Severity" value={severity} onChange={(e) => setSeverity(e.target.value)}>
          <option value="">Any severity</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
        </select>
        <select className="in-select" aria-label="Competitor" value={competitor} onChange={(e) => setCompetitor(e.target.value)}>
          <option value="">Every site</option>
          {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </div>
      {status === 'error' && <p className="in-error">{error}</p>}
      {status !== 'ready' && status !== 'error' && <div className="in-skel" />}
      {status === 'ready' && (data.items.length ? (
        <ul className="in-feed">
          {data.items.map((x) => (
            <li key={x.id} className="in-item">
              <span className="in-item-who">{x.competitor}</span>
              <span className="in-item-line">{x.line}</span>
              <span className="in-item-meta">
                <Chip tone={x.severity}>{x.severity}</Chip>
                <Chip tone="idle">{KIND_LABEL[x.kind] || x.kind}</Chip>
                <span className="in-muted">{ago(x.confirmed_at)}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : <p className="in-muted">Nothing confirmed with these filters yet.</p>)}
    </section>
  );
}

export default function IntelHome() {
  const all = useVaultData('/api/intel/watchlists');
  const [active, setActive] = useState(null);
  const lists = all.data?.watchlists || [];
  useEffect(() => {
    if (!active && lists.length) setActive(lists[0].id);
  }, [lists, active]);
  const one = useVaultData(active ? `/api/intel/watchlists/${active}` : null);
  const wl = one.data?.watchlist;
  const sites = one.data?.sites || [];
  const limits = one.data?.limits;
  const latest = one.data?.briefs?.[0] || null;
  const brief = useVaultData(latest ? `/api/intel/briefs/${latest.id}` : null);
  const briefRow = latest && brief.data ? { ...latest, data: brief.data.brief } : null;
  const trends = briefRow?.data?.trends || [];
  const rivals = sites.filter((s) => s.role !== 'own');
  const used = limits?.used ?? rivals.length;
  const cap = limits?.competitors ?? 0;
  const pending = useMemo(() => sites.reduce((n, s) => n + (s.pending ? 1 : 0), 0), [sites]);

  return (
    <div className="in-page">
      <header className="in-head">
        <div>
          <p className="in-eyebrow">Market Intel</p>
          <h1 className="in-title">Know the moment a <strong>competitor changes</strong></h1>
          <p className="in-sub">Pricing, positioning, launches, design and stack, checked daily on every competitor&apos;s key pages, and a brief every Monday.</p>
        </div>
        {lists.length > 1 && (
          <nav className="in-tabs" aria-label="Watchlists">
            {lists.map((l) => <button key={l.id} type="button" className="in-tab" aria-current={l.id === active} onClick={() => setActive(l.id)}>{l.name}</button>)}
          </nav>
        )}
      </header>
      <Gate gate={all.gate} what="Market Intel" />
      {all.status === 'error' && <p className="in-error">{all.error}</p>}
      {all.status === 'ready' && !lists.length && (
        <div className="in-bento">
          <CreateWatchlist limits={all.data.limits} onCreated={(id) => { setActive(id); all.refetch(); }} />
          <section className="in-card in-lime span-5">
            <h2>What you get</h2>
            <p className="in-trend">Up to 8 key pages per competitor, found from the sitemap and the nav.</p>
            <ul className="in-muted" style={{ margin: 0, paddingLeft: 18, color: 'var(--navy)' }}>
              <li>Price and plan changes, parsed from the pricing table</li>
              <li>Headline and value-prop rewrites, new nav items and pages</li>
              <li>Launches: changelog posts, &quot;new&quot; badges, hero announcements</li>
              <li>Brand colour, type, hero and stack changes</li>
              <li>An instant alert for big moves, a brief every Monday</li>
            </ul>
          </section>
        </div>
      )}
      {wl && (
        <div className="in-bento">
          <BriefCard brief={briefRow} />
          <section className="in-card in-navy span-5">
            <div className="in-card-head"><h2>{wl.name}</h2><p>{limits?.plan ? `${limits.plan[0].toUpperCase()}${limits.plan.slice(1)} plan` : ''}</p></div>
            <div className="in-stats">
              <div className="in-stat"><strong>{briefRow?.data?.stats?.changes ?? 0}</strong><span>changes this week</span></div>
              <div className="in-stat"><strong>{briefRow?.data?.stats?.high ?? 0}</strong><span>high severity</span></div>
              <div className="in-stat"><strong>{rivals.length}</strong><span>competitors watched</span></div>
              <div className="in-stat"><strong>{pending}</strong><span>waiting to confirm</span></div>
            </div>
            <div>
              <p className="in-muted" style={{ marginBottom: 6 }}>{used} of {cap} competitors on your plan</p>
              <div className="in-meter" role="img" aria-label={`${used} of ${cap} used`}><i style={{ width: pct(cap ? used / cap : 0) }} /></div>
            </div>
          </section>
          {trends.length > 0 && (
            <section className="in-card in-lime span-12" aria-label="Market trends">
              <p className="in-eyebrow" style={{ color: 'var(--navy)', margin: 0 }}>Market trend</p>
              {trends.slice(0, 3).map((t) => <p key={t.id} className="in-trend">{t.text}</p>)}
            </section>
          )}
          <section className="in-card span-12" aria-labelledby="in-comps-h">
            <div className="in-card-head"><h2 id="in-comps-h">Competitors</h2><p>Open one for its timeline, pricing history, stack and design DNA</p></div>
            <div className="in-comps">
              {sites.map((s) => {
                const st = STATUS_LABEL[s.status] || STATUS_LABEL.active;
                return (
                  <a key={s.id} className={`in-comp${s.role === 'own' ? ' in-comp-own' : ''}`} href={`/intel/competitor?id=${s.id}`}>
                    <span className="in-mono" aria-hidden="true">{monogram(s.name)}</span>
                    <span>
                      <b>{s.name}{s.role === 'own' ? ' (you)' : ''}</b>
                      <small>{s.host} · {s.last_checked_at ? `checked ${ago(s.last_checked_at)}` : 'first check queued'}</small>
                      <span style={{ display: 'flex', gap: 6, marginTop: 6 }}><Chip tone={st.tone}>{st.label}</Chip>{s.pending ? <Chip tone="medium">confirming</Chip> : null}</span>
                    </span>
                  </a>
                );
              })}
            </div>
            {wl.role !== 'viewer' && <AddSite watchlistId={wl.id} onAdded={one.refetch} />}
          </section>
          <Feed watchlistId={wl.id} sites={sites} />
        </div>
      )}
    </div>
  );
}
