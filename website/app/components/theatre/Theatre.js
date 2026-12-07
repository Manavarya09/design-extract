'use client';

import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { theatreReducer, initialTheatreState } from '../../../lib/theatre-reducer.js';
import BrowserStage from './BrowserStage.js';
import SystemRail from './SystemRail.js';
import StageTicker from './StageTicker.js';
import ResultViewer from '../ResultViewer.js';
import ExtractSpecimen from '../brand/ExtractSpecimen';
import { livePausedMessage } from '../../../lib/static-site.js';
import { LIVE_API, apiFetch, paywallFrom } from '../../../lib/api.js';
import { STRIPE_SAMPLE } from './sample.js';

const STAGE_LABEL = {
  crawl: 'Loading the page',
  colors: 'Reading the palette',
  typography: 'Reading the type',
  spacing: 'Measuring spacing',
  shadows: 'Reading shadows',
  borders: 'Reading radii',
  components: 'Grouping components',
  regions: 'Naming page regions',
  a11y: 'Checking contrast',
  score: 'Scoring the system',
};

const SUGGESTIONS = ['stripe.com', 'linear.app', 'vercel.com', 'notion.so', 'figma.com'];

export default function Theatre({
  autoStart = null,
  live = false,
  compact = false,
  big = false,
  redirectOnSubmit = false,
  // A recorded read (NDJSON) to play on a loop instead of calling the server.
  reel = null,
}) {
  const [state, dispatch] = useReducer(theatreReducer, initialTheatreState);
  const [activeUrl, setActiveUrl] = useState(autoStart || '');
  const [rateLimitMsg, setRateLimitMsg] = useState(null);
  const [downloadBusy, setDownloadBusy] = useState(false);
  const inputRef = useRef(null);
  const runningRef = useRef(false);
  const rootRef = useRef(null);

  // When embedded on the homepage we don't run inline — submitting opens the
  // dedicated big /watch page. Elsewhere (the /watch page itself) we run here.
  const go = useCallback((rawUrl) => {
    const url = (rawUrl || '').trim();
    if (!url) {
      if (redirectOnSubmit) window.location.href = '/watch';
      return;
    }
    if (redirectOnSubmit) {
      const full = url.startsWith('http') ? url : `https://${url}`;
      window.location.href = `/watch?u=${encodeURIComponent(full)}`;
      return;
    }
    run(url);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [redirectOnSubmit]);

  const handleDownload = useCallback(async () => {
    if (!state.files || downloadBusy) return;
    setDownloadBusy(true);
    try {
      const { zipFilesToUrl } = await import('../../../lib/zip-files.js');
      const { url, filename } = await zipFilesToUrl(state.files, {
        name: `designlang-${new Date().toISOString().slice(0, 10)}`,
      });
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } finally {
      setDownloadBusy(false);
    }
  }, [state.files, downloadBusy]);

  const run = useCallback(async (rawUrl, { replayOnly = false } = {}) => {
    const url = (rawUrl || '').trim();
    if (!url || runningRef.current) return;
    if (!LIVE_API) {
      // Built without an API server: the hero stays still, a submit points at the CLI.
      dispatch(replayOnly ? { type: 'idle' } : { type: 'error', error: livePausedMessage(url) });
      return;
    }
    runningRef.current = true;
    setRateLimitMsg(null);
    setActiveUrl(url.startsWith('http') ? url : `https://${url}`);
    dispatch({ type: 'start' });

    let res;
    try {
      res = await apiFetch('/api/extract?theatre=1', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url, theatre: true, replayOnly }),
      });
    } catch {
      dispatch({ type: 'error', error: 'Network error — check your connection.' });
      runningRef.current = false;
      return;
    }

    if (!res.ok) {
      // A replay on page load never asks anyone to sign in or pay: with no cached
      // reel the demo simply stays still until the visitor submits a site.
      if (replayOnly) {
        dispatch({ type: 'idle' });
        runningRef.current = false;
        return;
      }
      const gated = await paywallFrom(res, url);
      if (gated) {
        dispatch({ type: 'error', error: gated.error });
        runningRef.current = false;
        return;
      }
      let body = null;
      try { body = await res.json(); } catch {}
      if (res.status === 429) setRateLimitMsg(body?.error || 'The site is busy right now. Use the CLI for unlimited.');
      dispatch({ type: 'error', error: body?.error || 'Could not read that site. Try another URL.' });
      runningRef.current = false;
      return;
    }
    if (!res.body) {
      dispatch({ type: 'error', error: 'Your browser does not support streaming.' });
      runningRef.current = false;
      return;
    }

    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = '';
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        let nl;
        while ((nl = buffer.indexOf('\n')) !== -1) {
          const line = buffer.slice(0, nl).trim();
          buffer = buffer.slice(nl + 1);
          if (line) {
            try { dispatch(JSON.parse(line)); } catch { /* partial line */ }
          }
        }
      }
      if (buffer.trim()) {
        try { dispatch(JSON.parse(buffer.trim())); } catch {}
      }
      dispatch({ type: 'end' });
    } catch {
      dispatch({ type: 'error', error: 'Stream interrupted. Try another URL.' });
    } finally {
      runningRef.current = false;
    }
  }, []);

  // Autoplay on mount only ever replays a cached reel. A live run spends the
  // visitor's free run, so a link (?u=) just prefills the site and waits for
  // their click.
  useEffect(() => {
    if (!autoStart) return;
    if (live && inputRef.current) inputRef.current.value = autoStart.replace(/^https?:\/\//, '').replace(/\/$/, '');
    run(autoStart, { replayOnly: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStart, live]);

  // The homepage plays a recorded stripe.com read on a loop, paced by its
  // frame timestamps. It starts once the reader scrolls into view and never
  // touches the server; a real read happens on /watch.
  useEffect(() => {
    if (!reel || !rootRef.current) return undefined;
    let stop = false;
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const play = async () => {
      let events;
      try {
        const text = await fetch(reel).then((r) => r.text());
        events = text.split('\n').filter(Boolean).map((l) => JSON.parse(l));
      } catch {
        return;
      }
      while (!stop) {
        setActiveUrl('https://stripe.com');
        dispatch({ type: 'start' });
        let clock = 0;
        for (const e of events) {
          if (stop) return;
          const at = e.type === 'frame' && typeof e.t === 'number' ? Math.max(e.t, clock + 20) : clock + 35;
          await sleep(at - clock);
          clock = at;
          dispatch(e);
        }
        // The reel carries no files; mark the run done rather than timed out.
        dispatch({ type: 'files', files: null });
        await sleep(5000);
      }
    };
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      play();
    }, { rootMargin: '200px' });
    io.observe(rootRef.current);
    return () => { stop = true; io.disconnect(); };
  }, [reel]);

  const onSubmit = useCallback((e) => {
    e.preventDefault();
    go(inputRef.current?.value || '');
  }, [go]);

  // A looping reel never locks the form: typing or clicking always leads to /watch.
  const streaming = state.status === 'streaming' && !reel;
  // Nothing has run or replayed yet: show the sample read instead of empty boxes.
  const idle = !streaming && !state.frame && state.swatches.length === 0 && !state.summary;
  const stageLabel = state.stage ? STAGE_LABEL[state.stage] || state.stage : null;

  return (
    <div ref={rootRef} className={`thtr ${compact ? 'is-compact' : ''} ${big ? 'is-big' : ''}`}>
      <form className="thtr-form" onSubmit={onSubmit}>
        <span className="thtr-form-prefix">https://</span>
        <input
          ref={inputRef}
          className="thtr-form-input"
          type="text"
          inputMode="url"
          placeholder="stripe.com"
          aria-label="Website URL to read"
          defaultValue=""
          disabled={streaming}
        />
        <button className="thtr-form-go" type="submit" disabled={streaming}>
          {streaming ? 'Reading…' : 'Read site'}
        </button>
      </form>

      <div className="thtr-suggest">
        <span className="thtr-suggest-label">Try</span>
        {SUGGESTIONS.map((h) => (
          <button key={h} type="button" className="thtr-chip" disabled={streaming} onClick={() => go(h)}>
            {h}
          </button>
        ))}
      </div>

      {rateLimitMsg && <p className="thtr-note">{rateLimitMsg}</p>}
      {state.status === 'error' && !rateLimitMsg && <p className="thtr-note">{state.error}</p>}

      <div className="thtr-split">
        <BrowserStage
          url={activeUrl}
          frame={state.frame}
          status={state.status}
          cached={state.cached}
          stageLabel={stageLabel}
          sample={idle ? STRIPE_SAMPLE : null}
        />
        <SystemRail
          swatches={state.swatches}
          fontSample={state.fontSample}
          dimensions={state.dimensions}
          summary={state.summary}
          sample={idle ? STRIPE_SAMPLE : null}
        />
      </div>

      <StageTicker stage={state.stage} stagesSeen={state.stagesSeen} />

      {(live || big) && state.status === 'done' && state.files && (
        <div className="thtr-output">
          <div className="thtr-output-head">
            <h3 className="thtr-output-title">Everything designlang read from {hostOf(activeUrl)}</h3>
            <div className="thtr-actions">
            </div>
          </div>
          <ExtractSpecimen
            files={state.files}
            host={hostOf(activeUrl)}
            actions={<button type="button" className="btn" onClick={handleDownload} disabled={downloadBusy}>{downloadBusy ? 'Packing the files…' : 'Download every file'}</button>}
          />
          <h3 className="thtr-output-title thtr-files-title">The files</h3>
          <ResultViewer files={state.files} onDownloadZip={handleDownload} downloadBusy={downloadBusy} />
        </div>
      )}
    </div>
  );
}

function hostOf(url) {
  try {
    return new URL(url.startsWith('http') ? url : `https://${url}`).hostname.replace(/^www\./, '');
  } catch {
    return 'the site';
  }
}
