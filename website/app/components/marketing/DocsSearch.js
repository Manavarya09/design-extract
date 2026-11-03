'use client';

// The help center search box. The index is built at build time and passed in;
// matching runs here, in the browser, with no request.

import { useId, useMemo, useState } from 'react';
import { search } from '../../../lib/marketing/search.js';

export default function DocsSearch({ index, autoFocus = false }) {
  const id = useId();
  const [q, setQ] = useState('');
  const results = useMemo(() => search(index, q, 8), [index, q]);
  const active = q.trim().length > 0;

  return (
    <div className="dk-search" role="search">
      <label htmlFor={id}>Search the docs</label>
      <div className="dk-search-box">
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="8" cy="8" r="5.5" /><path d="m12.5 12.5 3.5 3.5" /></svg>
        <input
          id={id}
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Try “monitor”, “--dark” or “credits”"
          autoComplete="off"
          spellCheck={false}
          autoFocus={autoFocus}
          aria-controls={`${id}-results`}
        />
      </div>
      <div id={`${id}-results`} aria-live="polite">
        {active && results.length > 0 && (
          <>
            <p className="visually-hidden">{results.length} {results.length === 1 ? 'result' : 'results'}</p>
            <ul className="dk-results">
              {results.map((r) => (
                <li key={r.href + r.title}>
                  <a href={r.href}>
                    <b>{r.title}</b>
                    <span>{r.summary}</span>
                    <small>{r.group}</small>
                  </a>
                </li>
              ))}
            </ul>
          </>
        )}
        {active && results.length === 0 && (
          <p className="dk-empty">Nothing matches “{q.trim()}”. Try a shorter word, or browse the topics below.</p>
        )}
      </div>
    </div>
  );
}
