'use client';

// The board: every scored site, filtered by kind of site and size league and
// ranked overall or by one craft. Ranking runs in the browser with the same
// rank() the server and the tests use.

import { useEffect, useMemo, useState } from 'react';
import { rank } from '../../lib/awards/rank.js';
import { CRAFTS } from '../../lib/awards/crafts.js';
import { KINDS, LEAGUES, kindById, leagueById } from '../../lib/awards/categories.js';
import { Palette, CraftBars, Ribbon, short } from './parts.js';

const read = () => {
  const p = new URLSearchParams(window.location.search);
  const pick = (key, ids) => (ids.includes(p.get(key)) ? p.get(key) : null);
  return { kind: pick('kind', KINDS.map((k) => k.id)), league: pick('league', LEAGUES.map((l) => l.id)), craft: pick('craft', CRAFTS.map((c) => c.id)) || 'overall' };
};

function Chip({ on, onClick, children, count, empty }) {
  return <button type="button" className={`aw-chip${empty ? ' is-empty' : ''}`} aria-pressed={on} onClick={onClick}>{children}{count != null ? <small>{count}</small> : null}</button>;
}

export default function Board({ rows }) {
  const [f, setF] = useState({ kind: null, league: null, craft: 'overall' });
  useEffect(() => { setF(read()); }, []);
  const set = (patch) => {
    const next = { ...f, ...patch };
    setF(next);
    const p = new URLSearchParams();
    if (next.kind) p.set('kind', next.kind);
    if (next.league) p.set('league', next.league);
    if (next.craft !== 'overall') p.set('craft', next.craft);
    window.history.replaceState(null, '', `${window.location.pathname}${p.size ? `?${p}` : ''}`);
  };

  const ranked = useMemo(() => rank(rows, f), [rows, f]);
  const count = (key, id) => rows.filter((r) => r[key] === id).length;
  const craft = CRAFTS.find((c) => c.id === f.craft);
  const scope = [f.kind ? kindById(f.kind).label : 'All sites', f.league ? `${leagueById(f.league).label.toLowerCase()} league` : null].filter(Boolean).join(', ');

  return (
    <>
      <div className="aw-filters">
        <div className="aw-filter">
          <span id="aw-f-kind">Kind of site</span>
          <div className="aw-chips" role="group" aria-labelledby="aw-f-kind">
            <Chip on={!f.kind} onClick={() => set({ kind: null })} count={rows.length}>All</Chip>
            {KINDS.filter((k) => k.id !== 'other' || count('kind', 'other')).map((k) => (
              <Chip key={k.id} on={f.kind === k.id} onClick={() => set({ kind: k.id })} count={count('kind', k.id)} empty={!count('kind', k.id)}>{k.label}</Chip>
            ))}
          </div>
        </div>
        <div className="aw-filter">
          <span id="aw-f-league">Size league</span>
          <div className="aw-chips" role="group" aria-labelledby="aw-f-league">
            <Chip on={!f.league} onClick={() => set({ league: null })}>All sizes</Chip>
            {LEAGUES.map((l) => <Chip key={l.id} on={f.league === l.id} onClick={() => set({ league: l.id })} count={count('league', l.id)}>{l.label}</Chip>)}
          </div>
        </div>
        <div className="aw-filter">
          <span id="aw-f-craft">Ranked by</span>
          <div className="aw-chips" role="group" aria-labelledby="aw-f-craft">
            <Chip on={f.craft === 'overall'} onClick={() => set({ craft: 'overall' })}>Overall</Chip>
            {CRAFTS.map((c) => <Chip key={c.id} on={f.craft === c.id} onClick={() => set({ craft: c.id })}>{c.label}</Chip>)}
          </div>
        </div>
      </div>

      <div className="aw-board" role="table" aria-label={`${scope}, ranked by ${craft ? craft.label : 'overall score'}`}>
        <div className="aw-board-head" role="row">
          <span role="columnheader">Rank</span>
          <span role="columnheader">Site</span>
          <span role="columnheader" className="aw-hide-s">Colours</span>
          <span role="columnheader" className="aw-hide-s">Crafts</span>
          <span role="columnheader" className="num">{craft ? craft.label : 'Score'}</span>
        </div>
        {ranked.length === 0 ? (
          <div className="aw-empty">
            <h3>No {f.kind ? kindById(f.kind).plural : 'sites'} {f.league ? `in the ${leagueById(f.league).label.toLowerCase()} league ` : ''}have been read yet</h3>
            <p>This league is open. The first site read here leads it, and it stays first until a better score arrives. Reading a site is free.</p>
            <a className="aw-btn is-ink" href="/#demo">Read a site</a>
          </div>
        ) : ranked.map((r) => (
          <a key={r.site.host} href={`/awards/${r.site.host}`} role="row" className={`aw-row${r.rank === 1 ? ' is-first' : ''}`}>
            <span role="cell" className="aw-rank">{r.rank}{r.tied ? <small>=</small> : null}</span>
            <span role="cell" className="aw-site">
              <span className="aw-site-name"><b>{r.site.name}</b><span>{r.site.host}</span></span>
              <span className="aw-site-meta">{kindById(r.site.kind).label} · {leagueById(r.site.league)?.label || 'Unsized'} league</span>
              {r.site.honours.length ? <span className="aw-ribbons">{r.site.honours.slice(0, 3).map((h) => <Ribbon key={h}>{h}</Ribbon>)}</span> : null}
            </span>
            <span role="cell" className="aw-hide-s"><Palette colors={r.site.palette} /></span>
            <span role="cell" className="aw-hide-s"><CraftBars crafts={r.site.result.crafts} active={f.craft} /></span>
            <span role="cell" className="num aw-score">{short(r.value)}</span>
          </a>
        ))}
      </div>
    </>
  );
}
