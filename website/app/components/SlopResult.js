// A Slop Score result: the score on a measuring rule, then one card per tell
// with what was measured and where. No hooks, so the server-rendered share
// page and the client tool on /slop both use it.

const BAND_WORDS = { distinct: 'Looks distinct', mixed: 'Some generic tells', generic: 'Looks generic' };
const BANDS = [
  { id: 'distinct', from: 0, to: 34 },
  { id: 'mixed', from: 35, to: 64 },
  { id: 'generic', from: 65, to: 100 },
];

// Strict colour syntax only: the value comes from a scraped page.
const SWATCH = /#[0-9a-f]{6}\b|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*(?:,\s*[0-9.]+\s*)?\)/i;

function Evidence({ where, value }) {
  const color = String(value).match(SWATCH)?.[0];
  return (
    <li className="slop-ev">
      <span className="slop-ev-where">{where}</span>
      <span className="slop-ev-value">
        {color ? <i className="slop-ev-chip" style={{ background: color }} aria-hidden /> : null}
        {value}
      </span>
    </li>
  );
}

export function SlopRule({ score, band }) {
  return (
    <div className="slop-rule" role="img" aria-label={`Slop Score ${score} out of 100: ${BAND_WORDS[band]}`}>
      <div className="slop-rule-track">
        {BANDS.map((b) => (
          <div key={b.id} className={`slop-rule-zone is-${b.id}${b.id === band ? ' is-here' : ''}`} style={{ flexGrow: b.to - b.from + 1 }}>
            <span>{BAND_WORDS[b.id]}</span>
          </div>
        ))}
        <div className="slop-rule-ticks" aria-hidden>
          {Array.from({ length: 21 }, (_, i) => <i key={i} className={i % 5 === 0 ? 'is-major' : ''} />)}
        </div>
        <div className="slop-rule-marker" style={{ left: `${score}%` }} aria-hidden>
          <b>{score}</b>
        </div>
      </div>
      <div className="slop-rule-scale" aria-hidden><span>0</span><span>50</span><span>100</span></div>
    </div>
  );
}

export default function SlopResult({ result }) {
  const g = result.generic;
  return (
    <div className="slop-result">
      <div className="slop-result-head">
        <div>
          <p className="slop-result-domain">{result.domain}</p>
          <p className="slop-result-score"><b>{g.score}</b><span>/100</span></p>
          <p className="slop-result-band">{BAND_WORDS[g.band]}</p>
        </div>
        <SlopRule score={g.score} band={g.band} />
      </div>
      {g.flags.length ? (
        <ul className="slop-flags">
          {g.flags.map((f) => (
            <li key={f.id} className="slop-flag">
              <h3>{f.label}</h3>
              {f.why ? <p>{f.why}</p> : null}
              <ul className="slop-evs">{f.evidence.slice(0, 4).map((e, i) => <Evidence key={i} {...e} />)}</ul>
            </li>
          ))}
        </ul>
      ) : (
        <p className="slop-clean">None of the ten known AI-design tells were measured on this page.</p>
      )}
      <p className="slop-measured">Read in a real browser at 1280×800 on {new Date(result.readAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}. Every flag above is a measured value, not a guess.</p>
    </div>
  );
}
