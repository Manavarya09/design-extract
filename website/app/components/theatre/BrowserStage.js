'use client';

// The left half of the stage: the live frame from the real browser.
// `frame.data` is a base64 JPEG straight off the CDP screencast, so it paints
// with a plain data: URL — no canvas, no decode dance. Before a run it shows
// a sample read (see sample.js) set in that site's own colours.

export default function BrowserStage({ url, frame, status, cached, stageLabel, sample }) {
  const streaming = status === 'streaming';
  const host = safeHost(url) || (sample && !streaming ? sample.host : '');

  return (
    <div className={`thtr-stage ${streaming ? 'is-live' : ''}`}>
      <div className="thtr-chrome">
        <div className="thtr-omnibox">
          <svg className="thtr-omnibox-lock" width="11" height="12" viewBox="0 0 11 12" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.3">
            <rect x="1" y="5" width="9" height="6.2" rx="1.4" />
            <path d="M3 5V3.6a2.5 2.5 0 0 1 5 0V5" />
          </svg>
          <span className="thtr-omnibox-host">{host || 'Paste a URL to begin'}</span>
          {cached && <span className="thtr-omnibox-tag">Replay of an earlier read</span>}
          {!frame && !streaming && sample && <span className="thtr-omnibox-tag">Sample result</span>}
        </div>
      </div>

      <div className="thtr-viewport">
        {frame ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="thtr-frame" alt="" src={`data:image/jpeg;base64,${frame.data}`} />
        ) : sample && !streaming ? (
          <SamplePage sample={sample} />
        ) : (
          <div className="thtr-skeleton" aria-hidden />
        )}

        {streaming && <div className="thtr-scan" aria-hidden />}

        {streaming && stageLabel && (
          <div className="thtr-readout" role="status">
            <span className="thtr-readout-pulse" aria-hidden />
            {stageLabel}
          </div>
        )}
      </div>
    </div>
  );
}

function SamplePage({ sample }) {
  return (
    <div className="thtr-sample">
      <div className="thtr-sample-head">
        <span>{sample.font}, weight {sample.fontWeight}</span>
        <span>{sample.host}</span>
      </div>
      <p className="thtr-sample-title" style={{ fontWeight: sample.fontWeight }}>{sample.headline}</p>
      <div className="thtr-sample-foot">
        <span className="thtr-sample-note">Read by designlang. Colours, type and spacing as extracted.</span>
        <span className="thtr-sample-strip" aria-label={`${sample.host} palette`}>
          {sample.palette.slice(0, 6).map((hex) => <i key={hex} style={{ background: hex }} />)}
        </span>
      </div>
    </div>
  );
}

function safeHost(url) {
  if (!url) return '';
  try {
    return new URL(url.startsWith('http') ? url : `https://${url}`).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}
