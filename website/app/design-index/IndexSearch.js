'use client';

// The Design Index list: filter by name and by Slop band, 120 at a time.
import { useMemo, useState } from 'react';

const BANDS = [['all', 'All'], ['distinct', 'Distinct'], ['mixed', 'Mixed'], ['generic', 'Generic']];
const PAGE = 120;

export default function IndexSearch({ list }) {
  const [q, setQ] = useState('');
  const [band, setBand] = useState('all');
  const [shown, setShown] = useState(PAGE);
  const hits = useMemo(() => {
    const term = q.trim().toLowerCase();
    return list.filter((e) => (band === 'all' || e.band === band) && (!term || e.domain.includes(term)));
  }, [q, band, list]);
  return (
    <div>
      <div className="ix-search">
        <label htmlFor="ix-q" className="sr-only">Find a site</label>
        <input id="ix-q" type="search" placeholder="Find a site, like stripe" value={q} onChange={(e) => { setQ(e.target.value); setShown(PAGE); }} />
        <div className="ix-filter" role="group" aria-label="Slop band">
          {BANDS.map(([k, label]) => <button key={k} type="button" aria-pressed={band === k} onClick={() => { setBand(k); setShown(PAGE); }}>{label}</button>)}
        </div>
        <span className="ix-count" aria-live="polite">{hits.length.toLocaleString('en-US')} sites</span>
      </div>
      <ul className="ix-grid">
        {hits.slice(0, shown).map((e) => (
          <li key={e.domain}><a href={`/design-index/${e.domain}`}><i style={{ background: /^#[0-9a-f]{6}$/i.test(e.primary || '') ? e.primary : 'transparent' }} aria-hidden /><span>{e.domain}</span></a></li>
        ))}
      </ul>
      {hits.length > shown ? <button type="button" className="btn-pill ix-more" onClick={() => setShown((n) => n + PAGE)}>Show more</button> : null}
    </div>
  );
}
