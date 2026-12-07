// A Slop Score report. The page that was scored sits in a browser frame on the
// left, the score on the right, and the tells below: every one with evidence
// and its fix when the report carries them, otherwise a count and a pointer to
// the free scan,
// which names them all with where they are and their fix. No hooks, so the
// server-rendered share page and the live tool on /slop both use it.

import { scanHref } from '../../lib/scan-link.js';

const BAND_WORDS = { distinct: 'Looks distinct', mixed: 'Some generic tells', generic: 'Looks generic' };
const BANDS = [
  { id: 'distinct', from: 0, to: 34 },
  { id: 'mixed', from: 35, to: 64 },
  { id: 'generic', from: 65, to: 100 },
];

// Strict colour syntax only: the value comes from a scraped page.
const SWATCH = /#[0-9a-f]{6}\b|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*(?:,\s*[0-9.]+\s*)?\)/i;

const day = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

// The browser frame: the live read streams into it, the report keeps its last frame.
export function SlopFrame({ domain, src, scanning = false, children }) {
  return (
    <figure className={`sf${scanning ? ' is-scanning' : ''}`}>
      <div className="sf-bar">
        <span className="sf-lock" aria-hidden>
          <svg width="11" height="12" viewBox="0 0 11 12" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="1" y="5" width="9" height="6" rx="1.5" /><path d="M3 5V3.5a2.5 2.5 0 0 1 5 0V5" /></svg>
        </span>
        <span className="sf-url">{domain}</span>
      </div>
      <div className="sf-view">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={`${domain} as our browser saw it`} />
        ) : (
          <div className="sf-empty" aria-hidden><i /><i /><i /><i /></div>
        )}
        {scanning ? <span className="sf-scan" aria-hidden /> : null}
        {children}
      </div>
    </figure>
  );
}

export function SlopRule({ score, band }) {
  return (
    <div className="sr-rule" role="img" aria-label={`Slop Score ${score} out of 100: ${BAND_WORDS[band]}`}>
      <div className="sr-rule-track">
        {BANDS.map((b) => (
          <span key={b.id} className={`sr-zone is-${b.id}${b.id === band ? ' is-here' : ''}`} style={{ flexGrow: b.to - b.from + 1 }} />
        ))}
        <span className="sr-pin" style={{ left: `${Math.max(1, Math.min(99, score))}%` }} aria-hidden />
      </div>
      <div className="sr-rule-labels" aria-hidden>
        {BANDS.map((b) => (
          <span key={b.id} style={{ flexGrow: b.to - b.from + 1 }} className={b.id === band ? 'is-here' : undefined}>{BAND_WORDS[b.id]}</span>
        ))}
      </div>
    </div>
  );
}

function Evidence({ where, value }) {
  const color = String(value).match(SWATCH)?.[0];
  return (
    <li>
      <span className="sr-ev-where">{where}</span>
      <span className="sr-ev-value">
        {color ? <i style={{ background: color }} aria-hidden /> : null}
        {value}
      </span>
    </li>
  );
}

// Free reports carry the score and how many tells, not which: the rows are
// placeholders, so there is nothing here to copy into an editor.
function Locked({ found, domain }) {
  return (
    <div className="sr-locked">
      <ol className="sr-locked-rows" aria-hidden>
        {Array.from({ length: Math.min(found, 5) }, (_, i) => <li key={i}><i /><span /><span /></li>)}
      </ol>
      <div className="sr-locked-card">
        <h3>See which {found === 1 ? 'tell it is' : `${found} tells they are`}, and how to fix {found === 1 ? 'it' : 'them'}</h3>
        <p>Scan your site names every tell, points at it on a screenshot of the page and gives its fix, on your key pages too. Free, no account.</p>
        <a className="btn-pill" href={scanHref(domain)}>Scan your site free</a>
      </div>
    </div>
  );
}

export default function SlopResult({ result }) {
  const g = result.generic;
  const found = g.found ?? g.flags.length;
  return (
    <article className="sr">
      <div className="sr-top">
        <SlopFrame domain={result.domain} src={result.thumb} />
        <div className="sr-score">
          <p className="sr-label">Slop Score</p>
          <p className="sr-num"><b>{g.score}</b><span>/100</span></p>
          <p className={`sr-band is-${g.band}`}>{BAND_WORDS[g.band]}</p>
          <SlopRule score={g.score} band={g.band} />
          <p className="sr-found">
            {found ? <><b>{found}</b> AI-design tell{found === 1 ? '' : 's'} found</> : 'No AI-design tells found'}
          </p>
          <p className="sr-meta">Read in a real browser at 1280×800 on {day(result.readAt)}. The same page always gets the same number.</p>
        </div>
      </div>

      {g.locked && found ? <Locked found={found} domain={result.domain} /> : found ? (
        <ol className="sr-tells">
          {g.flags.map((f) => (
            <li key={f.id} className="sr-tell">
              <div className="sr-tell-head">
                <h3>{f.label}</h3>
                {f.why ? <p>{f.why}</p> : null}
              </div>
              <ul className="sr-ev">{f.evidence.slice(0, 4).map((e, i) => <Evidence key={i} {...e} />)}</ul>
              {f.fix ? <p className="sr-fix"><b>Fix</b>{f.fix}</p> : null}
            </li>
          ))}
        </ol>
      ) : (
        <p className="sr-clean">Nothing generic measured on this page. It reads as designed, not generated.</p>
      )}
    </article>
  );
}
