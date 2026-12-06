'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { livePausedMessage } from '../../lib/static-site.js';
import { LIVE_API, apiFetch, paywallFrom } from '../../lib/api.js';
import { TokensIllustration, ContrastIllustration } from '../components/Illustrations';
import Art from '../components/Art';

const EXAMPLES = ['stripe.com', 'linear.app', 'vercel.com', 'notion.so'];

export default function StudioPlayground() {
  const [status, setStatus] = useState('idle'); // idle | loading | done | error
  const [html, setHtml] = useState(null);
  const [host, setHost] = useState(null);
  const [docUrl, setDocUrl] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const inputRef = useRef(null);

  // A standalone Blob URL of the studio doc, for "Open full ↗" in a new tab.
  useEffect(() => {
    if (!html) { setDocUrl(null); return; }
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    setDocUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [html]);

  const run = useCallback(async (rawUrl) => {
    const raw = (rawUrl != null ? rawUrl : (inputRef.current?.value || '')).trim();
    if (!raw) return;
    const url = /^https?:\/\//i.test(raw) ? raw : 'https://' + raw;
    if (!LIVE_API) {
      setErrorMsg(livePausedMessage(url));
      setStatus('error');
      return;
    }
    setStatus('loading');
    setErrorMsg(null);
    try {
      const res = await apiFetch('/api/studio', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      await paywallFrom(res);
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || 'Could not open the studio for that URL.');
        setStatus('error');
        return;
      }
      setHtml(json.html);
      setHost(json.hostname);
      setStatus('done');
      // Reflect the target in the URL so the page is shareable.
      try {
        const u = new URL(window.location.href);
        u.searchParams.set('url', raw.replace(/^https?:\/\//i, ''));
        window.history.replaceState(null, '', u);
      } catch {}
    } catch {
      setErrorMsg('Network error — please try again.');
      setStatus('error');
    }
  }, []);

  const onSubmit = (e) => {
    e.preventDefault();
    run();
  };

  // ?url= prefills the input. A live run spends the visitor's free run, so it
  // waits for their click, never a shared link alone.
  useEffect(() => {
    try {
      const q = new URL(window.location.href).searchParams.get('url');
      if (q && inputRef.current) inputRef.current.value = q.replace(/^https?:\/\//i, '');
    } catch {}
  }, []);

  const loading = status === 'loading';

  return (
    <main className="studio-page">
      <section className="studio-hero">
        <Art name="studio" className="is-hero" sizes="(max-width: 900px) 100vw, 1200px" priority />
        <h1 className="studio-title">
          Edit a website’s design system <strong>live</strong>, <span className="script">then export</span>
        </h1>
        <p className="studio-sub">
          Paste any URL. Tweak the extracted tokens in the inspector and watch a wall of real
          components, and a rebuilt page, restyle in real time. Then export DTCG tokens, CSS
          variables, or a Tailwind theme.
        </p>

        <form className="dx-form studio-form" onSubmit={onSubmit}>
          <span className="dx-form-prefix">https://</span>
          <label htmlFor="studio-url" className="visually-hidden">URL</label>
          <input
            id="studio-url"
            ref={inputRef}
            type="text"
            inputMode="url"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder="stripe.com"
            disabled={loading}
            className="dx-form-input"
          />
          <button type="submit" className="dx-form-submit" disabled={loading} aria-busy={loading}>
            {loading
              ? (<><span className="dx-spinner" aria-hidden /><span>Opening studio…</span></>)
              : (<><span>Open studio</span><span className="dx-form-kbd">↵</span></>)}
          </button>
        </form>

        <div className="dx-suggest">
          <span className="dx-suggest-label">Try</span>
          {EXAMPLES.map((s) => (
            <button
              key={s}
              type="button"
              className="dx-chip"
              disabled={loading}
              onClick={() => { if (inputRef.current) inputRef.current.value = s; run(s); }}
            >
              {s}
            </button>
          ))}
        </div>
      </section>

      <section className="studio-stage-shell" aria-live="polite">
        {status === 'error' && (
          <div className="state-card is-error" role="alert">
            <ContrastIllustration />
            <h3>That one <strong>did not open</strong></h3>
            <p>{errorMsg}</p>
            <button type="button" className="btn" onClick={() => inputRef.current?.focus()}>Try another URL</button>
          </div>
        )}
        {status === 'idle' && (
          <div className="studio-tiles">
            <article className="tile tone-purple" data-reveal>
              <TokensIllustration />
              <h3>Inspector</h3>
              <p>Colour pickers, type, shape, spacing and motion for every extracted token.</p>
            </article>
            <article className="tile tone-lime" data-reveal style={{ '--i': 1 }}>
              <ContrastIllustration />
              <h3>Live WCAG grading</h3>
              <p>Contrast is re-graded as you edit, on paper, white and dark backdrops.</p>
            </article>
            <article className="tile tone-white" data-reveal style={{ '--i': 2 }}>
              <h3>Component wall</h3>
              <p>Real components and a rebuilt page restyle together, so you see the whole system move.</p>
              <p className="studio-formats">Export DTCG, CSS variables or a Tailwind theme.</p>
            </article>
          </div>
        )}
        {loading && (
          <div className="state-card studio-loading" role="status">
            <div className="skeleton" style={{ width: 'min(480px, 100%)', height: 14 }} />
            <span className="dx-spinner" aria-hidden />
            <h3>Reading the <strong>live page</strong></h3>
            <p>Rendering the site in a real browser and lifting its colours, type and spacing. This takes a few seconds.</p>
          </div>
        )}
        {status === 'done' && html && (
          <div className="studio-frame-wrap">
            <div className="studio-frame-bar">
              <span className="studio-frame-dot" /><span className="studio-frame-dot" /><span className="studio-frame-dot" />
              <span className="studio-frame-host">{host}</span>
              {docUrl && (
                <a className="studio-frame-pop" href={docUrl} target="_blank" rel="noreferrer">
                  Open full screen
                </a>
              )}
            </div>
            <iframe
              className="studio-frame"
              title={`designlang studio — ${host || 'site'}`}
              srcDoc={html}
              sandbox="allow-scripts allow-downloads allow-popups allow-forms"
              allow="clipboard-write"
            />
          </div>
        )}
      </section>

      <style jsx>{`
        .studio-page { max-width: var(--maxw); margin: 0 auto; padding: clamp(40px, 6vw, 72px) var(--gutter) 96px; }
        .studio-title { font-size: clamp(38px, 5.6vw, 68px); font-weight: 400; letter-spacing: -0.035em; line-height: 1.04; margin: 0 0 20px; color: var(--fg); max-width: 12.96em; }
        .studio-title :global(strong) { font-weight: 800; }
        .studio-sub { max-width: 43.2em; color: var(--fg-2); font-size: 18px; line-height: 1.6; margin: 0 0 32px; }
        .studio-stage-shell { margin-top: 40px; }
        .studio-tiles { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
        .studio-tiles :global(.tile) { padding: 28px; }
        .studio-tiles :global(svg) { width: 150px; height: 112px; margin-bottom: 12px; }
        .studio-formats { margin-top: 8px !important; font-weight: 600; color: var(--purple-ink) !important; }
        .studio-loading { gap: 16px; }
        .studio-frame-wrap { border-radius: var(--radius-lg); overflow: hidden; background: var(--surface); box-shadow: var(--shadow-lift); }
        .studio-frame-bar { display: flex; align-items: center; gap: 8px; padding: 12px 18px; background: var(--surface); border-bottom: 1px solid var(--hairline); }
        .studio-frame-dot { width: 10px; height: 10px; border-radius: 999px; background: var(--hairline-2); }
        .studio-frame-host { margin-left: 8px; font-size: 14px; font-weight: 600; color: var(--fg); }
        .studio-frame-pop { margin-left: auto; font-size: 13px; font-weight: 600; color: var(--fg); background: var(--raised); padding: 8px 14px; border-radius: 999px; }
        .studio-frame-pop:hover { background: var(--lime); color: var(--navy); }
        .studio-frame { width: 100%; height: min(82vh, 920px); border: 0; display: block; background: #f3f1ea; }
        @media (max-width: 820px) { .studio-tiles { grid-template-columns: 1fr; } }
        @media (max-width: 640px) { .studio-frame { height: 78vh; } }
      `}</style>
    </main>
  );
}
