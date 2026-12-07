'use client';

// The Design Index list: find a site by name, 120 at a time. Every entry is
// in the HTML (past the first 120 they are hidden until "Show more"), so
// crawlers reach each entry page from here and not only from the sitemap.
import { useMemo, useState } from 'react';

const PAGE = 120;

export default function IndexSearch({ list }) {
  const [q, setQ] = useState('');
  const [shown, setShown] = useState(PAGE);
  const hits = useMemo(() => {
    const term = q.trim().toLowerCase();
    return list.filter((e) => !term || e.domain.includes(term));
  }, [q, list]);
  return (
    <div>
      <div className="ix-search">
        <label htmlFor="ix-q" className="sr-only">Find a site</label>
        <input id="ix-q" type="search" placeholder="Find a site, like stripe" value={q} onChange={(e) => { setQ(e.target.value); setShown(PAGE); }} />
        <span className="ix-count" aria-live="polite">{hits.length.toLocaleString('en-US')} sites</span>
      </div>
      <ul className="ix-grid">
        {hits.map((e, i) => (
          <li key={e.domain} hidden={i >= shown}><a href={`/design-index/${e.domain}`}><i style={{ background: /^#[0-9a-f]{6}$/i.test(e.primary || '') ? e.primary : 'transparent' }} aria-hidden /><span>{e.domain}</span></a></li>
        ))}
      </ul>
      {hits.length > shown ? <button type="button" className="btn-pill ix-more" onClick={() => setShown((n) => n + PAGE)}>Show more</button> : null}
    </div>
  );
}
