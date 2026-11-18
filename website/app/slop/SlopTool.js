'use client';

// The Slop Score tool. While the page is read, the browser frame shows what
// our browser paints, live, beside a log of the checks; when it is done the
// same frame holds the scored page and the report takes over. Results come
// from the API server and are shared at designlang.app/s/<id>.

import { useEffect, useRef, useState } from 'react';
import { API_BASE, accessToken } from '../../lib/api.js';
import SlopResult, { SlopFrame } from '../components/SlopResult';
import CopyCmd from '../components/CopyCmd';

const UNREADABLE = {
  'error-page': 'it showed an error or bot-check page',
  'consent-wall': 'it showed a cookie consent wall',
  'login-wall': 'it showed a sign-in page',
  blank: 'it was blank',
};

// The log beside the frame. Each step is done once the stream passes it; the
// middle ones advance on time while the browser works, since one read covers them.
const STEPS = [
  { id: 'queued', label: 'Getting a browser' },
  { id: 'open', label: 'Opening the page' },
  { id: 'paint', label: 'Watching it render' },
  { id: 'measure', label: 'Measuring colour, type and layout' },
  { id: 'scoring', label: 'Checking every known tell' },
];

function stepIndex(stage, elapsed, frames) {
  if (stage === 'queued') return 0;
  if (stage === 'scoring') return 4;
  if (stage === 'reading') {
    if (!frames) return 1;
    return elapsed > 7 ? 3 : 2;
  }
  return -1;
}

function host(value) {
  return String(value || '').trim().replace(/^https?:\/\//i, '').replace(/^www\./i, '').split(/[/?#]/)[0] || 'your page';
}

export default function SlopTool() {
  const [url, setUrl] = useState('');
  const [stage, setStage] = useState(null);
  const [frame, setFrame] = useState(null);
  const [frames, setFrames] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [target, setTarget] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (!stage) return undefined;
    const t0 = Date.now();
    const id = setInterval(() => setElapsed(Math.floor((Date.now() - t0) / 1000)), 500);
    return () => clearInterval(id);
  }, [stage !== null]); // eslint-disable-line react-hooks/exhaustive-deps

  async function run(input) {
    const value = (input ?? url).trim();
    if (!value) return;
    setResult(null); setError(null); setCopied(false); setFrame(null); setFrames(0); setElapsed(0);
    setTarget(host(value)); setStage('queued');
    if (!API_BASE) { setStage(null); setError({ message: `Live scoring isn't switched on in this build. Run it in your terminal: npx designlang slop ${value}` }); return; }
    try {
      // Signed in on a paid plan, the same call returns the full report.
      const token = await accessToken().catch(() => null);
      const headers = { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) };
      const res = await fetch(`${API_BASE}/api/slop`, { method: 'POST', headers, body: JSON.stringify({ url: value }) });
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
          if (ev.type === 'frame' && ev.data) { setFrame(`data:image/jpeg;base64,${ev.data}`); setFrames((n) => n + 1); }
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
  const at = stepIndex(stage, elapsed, frames);

  return (
    <div className="slop-tool">
      <form className="slop-form" onSubmit={(e) => { e.preventDefault(); run(); }}>
        <label htmlFor="slop-url" className="sr-only">Page to score</label>
        <input id="slop-url" type="text" inputMode="url" autoComplete="off" placeholder="Paste any URL, like linear.app" value={url} onChange={(e) => setUrl(e.target.value)} disabled={!!stage} required />
        <button type="submit" className="slop-go" disabled={!!stage}>{stage ? 'Reading…' : 'Get the score'}</button>
      </form>
      {!stage && !result ? <p className="slop-note">Free score, no account. For every tell, where it is and its fix, across your key pages, <a href="https://app.designlang.app/scan">scan your site</a>, also free.</p> : null}

      {stage ? (
        <section className="slop-live" aria-live="polite" aria-label={`Reading ${target}`}>
          <SlopFrame domain={target} src={frame} scanning />
          <div className="slop-log">
            <p className="slop-log-title">Reading <b>{target}</b></p>
            <ol>
              {STEPS.map((s, i) => (
                <li key={s.id} className={i < at ? 'is-done' : i === at ? 'is-now' : undefined}>
                  <span className="slop-log-dot" aria-hidden />
                  {s.label}
                </li>
              ))}
            </ol>
            <p className="slop-log-time">{elapsed}s · usually 10 to 20 seconds</p>
          </div>
        </section>
      ) : null}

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
          <div className="slop-actions">
            <button type="button" className="btn-pill" onClick={async () => { await navigator.clipboard.writeText(share); setCopied(true); }}>
              {copied ? 'Link copied' : 'Copy the share link'}
            </button>
            <a className="btn btn-ghost" href={share}>Open the share page</a>
            <span className="slop-actions-or">or in your terminal</span>
            <CopyCmd cmd={`npx designlang slop ${result.domain}`} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
