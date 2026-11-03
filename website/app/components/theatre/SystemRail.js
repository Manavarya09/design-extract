'use client';

// The right half of the stage: the design system assembling itself from the
// real token stream. Each swatch/specimen animates in (CSS, reduced-motion
// safe) as its token lands. Before a run it shows the sample read.

export default function SystemRail({ swatches, fontSample, dimensions, summary, sample }) {
  if (sample && swatches.length === 0 && !fontSample && dimensions.length === 0 && !summary) {
    return <SampleRail sample={sample} />;
  }
  return (
    <div className="thtr-rail">
      <Block label="Colour" count={swatches.length}>
        <div className="thtr-wells">
          {swatches.length === 0 && <Empty>Reading the palette…</Empty>}
          {swatches.map((s) => (
            <span
              key={s.path}
              className="thtr-well thtr-pop"
              style={{ background: s.hex }}
              title={`${s.path}: ${s.hex}`}
            />
          ))}
        </div>
      </Block>

      <Block label="Type">
        {fontSample ? (
          <div className="thtr-specimen thtr-pop" style={{ fontFamily: fontSample }}>
            <span className="thtr-specimen-big">Ag</span>
            <span className="thtr-specimen-name">{cleanFont(fontSample)}</span>
          </div>
        ) : (
          <Empty>Reading the type…</Empty>
        )}
      </Block>

      <Block label="Spacing" count={dimensions.length}>
        {dimensions.length ? (
          <div className="thtr-scale">
            {dimensions.slice(0, 8).map((d) => (
              <span
                key={d.path}
                className="thtr-scale-bar thtr-pop"
                style={{ height: `${Math.max(4, Math.min(48, d.px))}px` }}
                title={`${d.path}: ${d.raw}`}
              />
            ))}
          </div>
        ) : (
          <Empty>Measuring the spacing…</Empty>
        )}
      </Block>

      {summary && (
        <div className="thtr-summary thtr-pop">
          {summaryStats(summary).map((s) => (
            <span key={s.label} className="thtr-stat">
              <strong>{s.value}</strong>{s.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function SampleRail({ sample }) {
  return (
    <div className="thtr-rail">
      <Block label="Colour" count={sample.palette.length}>
        <div className="thtr-wells">
          {sample.palette.map((hex) => <span key={hex} className="thtr-well" style={{ background: hex }} title={hex} />)}
        </div>
        <ul className="thtr-hexes">
          {sample.palette.slice(0, 4).map((hex) => <li key={hex}>{hex}</li>)}
        </ul>
      </Block>
      <Block label="Type">
        <div className="thtr-specimen">
          <span className="thtr-specimen-big" style={{ fontWeight: sample.fontWeight }}>Ag</span>
          <span className="thtr-specimen-name">{sample.font}, {sample.fontWeight}</span>
        </div>
      </Block>
      <Block label="Spacing" count={sample.spacing.length}>
        <div className="thtr-scale">
          {sample.spacing.map((px) => (
            <span key={px} className="thtr-scale-bar" style={{ height: `${Math.round(px / 2)}px` }} title={`${px}px`} />
          ))}
        </div>
        <p className="thtr-scale-legend">{sample.spacing.join(' ')}</p>
      </Block>
      <div className="thtr-summary">
        {sample.stats.map((s) => (
          <span key={s.label} className="thtr-stat"><strong>{s.value}</strong>{s.label}</span>
        ))}
      </div>
    </div>
  );
}

function Block({ label, count, children }) {
  return (
    <section className="thtr-block">
      <header className="thtr-block-head">
        <span className="thtr-block-label">{label}</span>
        {count != null && count > 0 && <span className="thtr-block-count">{count}</span>}
      </header>
      {children}
    </section>
  );
}

function Empty({ children }) {
  return <p className="thtr-empty">{children}</p>;
}

function cleanFont(f) {
  return String(f).split(',')[0].replace(/["']/g, '').trim();
}

// `summary` shape comes from buildSummary() — pull a few headline counts.
function summaryStats(summary) {
  const out = [];
  const push = (value, label) => {
    if (value != null && value !== 0) out.push({ value, label });
  };
  push(summary.colors, 'colours');
  push(summary.componentCount, 'components');
  push(summary.spacingCount, 'spacing steps');
  const grade = summary.score?.grade;
  if (grade) out.push({ value: grade, label: 'grade' });
  else push(summary.cssVarCount, 'variables');
  return out.slice(0, 4);
}
