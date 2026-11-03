'use client';

// Only ever link to an http(s) site; anything else falls back to the host.
function safeSiteUrl(log) {
  return /^https?:\/\//i.test(log?.site_url || '') ? log.site_url : `https://${log?.host || ''}`;
}

// The public changelog page. The ref (token or slug) is read in the browser;
// data, feed links and structured data come from the API server.

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ago, applyHead, badgeUrl, feedUrl, fetchLog, monthlyScores, pageUrlFor, refFromLocation,
} from '../../lib/changelog/client.js';
import CopyCode from './CopyCode';
import Entry from './Entry';
import './log.css';

function Spark({ entries }) {
  const months = useMemo(() => monthlyScores(entries), [entries]);
  const max = Math.max(1, ...months.map((m) => m.score));
  const total = months.reduce((n, m) => n + m.n, 0);
  return (
    <div className="cl-spark">
      <p className="cl-spark-h">Drift by month</p>
      <svg viewBox="0 0 120 40" preserveAspectRatio="none" role="img" aria-label={`${total} changes in the last 12 months`}>
        {months.map((m, i) => {
          const h = m.score ? Math.max(4, (m.score / max) * 38) : 2;
          return <rect key={m.key} x={i * 10 + 1} y={40 - h} width="8" height={h} rx="2" fill={m.score ? '#d4f56b' : '#e4e4ea'} stroke={m.score ? '#1b1d3a' : 'none'} strokeWidth="0.8" />;
        })}
      </svg>
      <p className="cl-spark-n"><span>{months[0].label}</span><span>{months[11].label}</span></p>
    </div>
  );
}

export default function LogView() {
  const [ref, setRef] = useState(null);
  const [state, setState] = useState({ status: 'loading' });
  const [entries, setEntries] = useState([]);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const r = refFromLocation();
    setRef(r);
    if (!r) { setState({ status: 'missing' }); return; }
    fetchLog(r).then((res) => {
      if (res.status !== 'ok') { setState({ status: res.status }); return; }
      setState({ status: 'ok', log: res.data.log, seo: res.data.seo });
      setEntries(res.data.entries);
      setMore(res.data.hasMore);
      applyHead(res.data.seo, r);
    });
    // A page that isn't found must never be indexed.
    return () => {};
  }, []);

  useEffect(() => {
    if (state.status === 'missing' || state.status === 'error') {
      let el = document.head.querySelector('meta[name="robots"]');
      if (!el) { el = document.createElement('meta'); el.name = 'robots'; document.head.appendChild(el); }
      el.content = 'noindex,nofollow';
    }
  }, [state.status]);

  // Jump to a #e-<id> anchor once the entries are on the page.
  useEffect(() => {
    if (entries.length && window.location.hash) {
      document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
    }
  }, [entries.length]);

  const loadMore = useCallback(async () => {
    setBusy(true);
    const last = entries[entries.length - 1];
    const res = await fetchLog(ref, { before: last.occurred_at });
    if (res.status === 'ok') {
      setEntries((e) => [...e, ...res.data.entries]);
      setMore(res.data.hasMore);
    }
    setBusy(false);
  }, [entries, ref]);

  if (state.status === 'loading') return <main className="cl-page"><p className="cl-note" aria-live="polite">Loading the changelog&hellip;</p></main>;
  if (state.status === 'missing') {
    return (
      <main className="cl-page">
        <div className="cl-note">
          <h2>This changelog isn&rsquo;t available</h2>
          <p>It may have been unpublished by its owner, or the link is wrong. <a href="/log">Browse public design changelogs</a>.</p>
        </div>
      </main>
    );
  }
  if (state.status === 'error') {
    return <main className="cl-page"><div className="cl-note"><h2>Couldn&rsquo;t load the changelog</h2><p>Try again in a moment.</p></div></main>;
  }

  const { log } = state;
  const latest = entries[0];
  const pageHref = log.listed && log.slug ? log.slug : ref;

  return (
    <main className="cl-page">
      <header className="cl-hero">
        <div>
          <p className="cl-eyebrow">Design changelog</p>
          <h1 className="cl-title">{log.title}</h1>
          <p className="cl-host">
            Every confirmed design change on <a href={safeSiteUrl(log)} rel="nofollow noopener" target="_blank">{log.host}</a>
          </p>
          <div className="cl-pills">
            {log.verified
              ? <span className="cl-pill cl-pill-verified">&#10003; Verified owner</span>
              : <span className="cl-pill cl-pill-quiet">Unofficial, observed by designlang</span>}
            <span className="cl-pill">{latest ? `Last change ${ago(latest.occurred_at)}` : 'No changes yet'}</span>
            {entries.length > 0 && <span className="cl-pill">{entries.length}{more ? '+' : ''} change{entries.length === 1 ? '' : 's'}</span>}
          </div>
          <div className="cl-actions">
            <a className="cl-btn" href={feedUrl(ref)}>Atom feed</a>
            <a className="cl-btn cl-btn-quiet" href={feedUrl(ref, 'rss')}>RSS</a>
          </div>
        </div>
        <Spark entries={entries} />
      </header>

      {entries.length === 0 ? (
        <div className="cl-empty">
          <h2>Nothing has changed yet</h2>
          <p>A change appears here only after designlang sees it twice, ten minutes apart, so one-off banners and A/B tests never make it onto the page.</p>
        </div>
      ) : (
        <ol className="cl-timeline" aria-label="Design changes, newest first">
          {entries.map((e) => <Entry key={e.id} entry={e} log={log} refId={ref} />)}
        </ol>
      )}
      {more && (
        <div className="cl-more">
          <button type="button" className="cl-btn cl-btn-quiet" onClick={loadMore} disabled={busy}>{busy ? 'Loading' : 'Show older changes'}</button>
        </div>
      )}

      <section className="cl-embed" aria-labelledby="cl-embed-h">
        <h2 id="cl-embed-h">Add this to your site</h2>
        <p>A live badge and a &ldquo;latest change&rdquo; card for your README or footer.</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="cl-embed-badge" src={badgeUrl(ref)} alt="Design changelog badge" height="22" />
        <CopyCode label="Markdown badge" text={`[![design changelog](${badgeUrl(ref)})](${pageUrlFor(pageHref)})`} />
        <CopyCode label="Latest change card" text={`<iframe src="${window.location.origin}/log/embed?r=${ref}" title="Latest design change" width="420" height="190" style="border:0;border-radius:16px" loading="lazy"></iframe>`} />
      </section>

      <p className="cl-foot">
        {log.footer_line ? `${log.footer_line} · ` : ''}
        Made with <a href="https://designlang.app">designlang</a>. <a href="/log">More changelogs</a>
      </p>
    </main>
  );
}
