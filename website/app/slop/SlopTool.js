'use client';

// The Slop Score tool: paste a URL, watch the read, get the score and every
// tell with what was measured. Results come from the API server and are
// shared at designlang.app/s/<id>.

import { useEffect, useRef, useState } from 'react';
import { API_BASE } from '../../lib/api.js';
import SlopResult from '../components/SlopResult';

const STAGES = { queued: 'Waiting for a browser', reading: 'Reading the page in a real browser', scoring: 'Checking it for the ten tells' };
const UNREADABLE = {
  'error-page': 'it showed an error or bot-check page',
  'consent-wall': 'it showed a cookie consent wall',
  'login-wall': 'it showed a sign-in page',
  blank: 'it was blank',
};

export default function SlopTool() {
  const [url, setUrl] = useState('');
  const [stage, setStage] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);
  const started = useRef(false);

  async function run(target) {
    const value = (target ?? url).trim();
    if (!value) return;
    setResult(null); setError(null); setCopied(false); setStage('queued');
    if (!API_BASE) { setStage(null); setError({ message: `Live scoring isn't switched on in this build. Run it in your terminal: npx designlang slop ${value}` }); return; }
    try {
      const res = await fetch(`${API_BASE}/api/slop`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url: value }) });
      if (!res.ok || !res.body) {
        const body = await res.json().catch(() => ({}));
        setStage(null); setError({ code: body.error, message: body.message || 'Something went wrong. Try again in a minute.' }); return;
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = '';
      for (;;) {
        const { value: chunk, done } = await reader.read();
        if (done) break;
        buf += dec.decode(chunk, { stream: true });
        let nl;
        while ((nl = buf.indexOf('\n')) >= 0) {
          const line = buf.slice(0, nl).trim();
          buf = buf.slice(nl + 1);
          if (!line) continue;
          const ev = JSON.parse(line);
          if (ev.type === 'stage') setStage(ev.name);
          if (ev.type === 'result') { setStage(null); setResult(ev); window.history.replaceState(null, '', `/slop?url=${encodeURIComponent(ev.domain)}`); }
          if (ev.type === 'error') { setStage(null); setError({ code: ev.error, message: ev.message }); }
        }
      }
    } catch {
      setStage(null); setError({ message: 'Could not reach designlang. Check your connection and try again.' });
    }
  }

  // /slop?url=stripe.com scores straight away (links from the CLI and share pages).
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const q = new URLSearchParams(window.location.search).get('url');
    if (q) { setUrl(q); run(q); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const share = result && !result.unreadable ? `https://designlang.app/s/${result.id}` : null;

  return (
    <div className="slop-tool">
      <form className="slop-form" onSubmit={(e) => { e.preventDefault(); run(); }}>
        <label htmlFor="slop-url" className="sr-only">Page to score</label>
        <input id="slop-url" type="text" inputMode="url" autoComplete="off" placeholder="Paste any URL, like linear.app" value={url} onChange={(e) => setUrl(e.target.value)} disabled={!!stage} required />
        <button type="submit" className="slop-go" disabled={!!stage}>{stage ? 'Scoring…' : 'Score it'}</button>
      </form>
      <p className="slop-note" role="status" aria-live="polite">
        {stage ? `${STAGES[stage] || 'Working'}…` : 'Free, no account. Results are kept for 7 days and shared as a link.'}
      </p>

      {error ? (
        <div className="slop-error" role="alert">
          <p>{error.code === 'slop_busy' ? 'Busy for now. ' : ''}{error.message}</p>
        </div>
      ) : null}

      {result?.unreadable ? (
        <div className="slop-error" role="alert">
          <p>We couldn&apos;t score {result.domain}: {UNREADABLE[result.unreadable.reason] || 'it did not load properly'}, so there is nothing real to measure. Try the page behind it, or run it locally where you can sign in: <code>npx designlang slop {result.domain}</code></p>
        </div>
      ) : null}

      {result?.generic ? (
        <div className="slop-out">
          <SlopResult result={result} />
          <div className="slop-share-row">
            <button type="button" className="btn-pill" onClick={async () => { await navigator.clipboard.writeText(share); setCopied(true); }}>
              {copied ? 'Link copied' : 'Copy the share link'}
            </button>
            <a className="slop-share-open" href={share}>Open the share page</a>
            <code className="slop-cli">npx designlang slop {result.domain}</code>
          </div>
        </div>
      ) : null}
    </div>
  );
}
