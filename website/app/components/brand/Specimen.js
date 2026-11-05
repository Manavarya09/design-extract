// The brand specimen: a measured design system laid out as a specimen book,
// dressed in the brand's own colours. Shared by /design-system/<brand> and
// /gallery/<slug>. Server components; the interactive parts are in
// SpecimenClient.js. Every value shown comes from the brand's extraction.

import { CopyHex, TypeTester, SpecimenNav } from './SpecimenClient';
import './specimen.css';

const n = (v) => Number(v).toLocaleString('en-US');

function rgb(hex) {
  const h = String(hex || '').replace('#', '');
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
}
function luminance(hex) {
  const c = rgb(hex);
  if (!c) return 1;
  const [r, g, b] = c.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export const inkOn = (hex) => (luminance(hex) > 0.38 ? '#111216' : '#ffffff');

// Every colour the page paints, sized by how often it is used. Log-scaled, so
// a brand colour on twelve buttons is still visible next to 6,000 text nodes.
function paletteOf(b) {
  const seen = new Set();
  const out = [];
  for (const r of b.colors.roles) if (!seen.has(r.hex)) { seen.add(r.hex); out.push({ hex: r.hex, count: r.count || 1, label: r.role }); }
  for (const c of b.colors.neutrals) if (!seen.has(c.hex)) { seen.add(c.hex); out.push({ hex: c.hex, count: c.count || 1, label: null }); }
  return out.slice(0, 14).map((c) => ({ ...c, weight: 1 + Math.log10(1 + c.count) }));
}

export function SpecimenHero({ b, eyebrow, actions, inline = false }) {
  const bg = b.colors.bg || (b.theme === 'dark' ? '#0d0e10' : '#ffffff');
  const ink = inkOn(bg);
  const palette = paletteOf(b);
  const stats = [
    [b.colors.roles.length + b.colors.neutrals.length, 'colours'],
    [b.fonts.length, b.fonts.length === 1 ? 'typeface' : 'typefaces'],
    [b.typeScale.length, 'type sizes'],
    [b.spacing.length, 'spacing steps'],
    [b.radii.length, 'corner radii'],
    [b.components.reduce((s, c) => s + (c.count || 0), 0), 'components'],
  ].filter(([v]) => v > 0);
  return (
    <section className={`spx-hero${inline ? ' is-inline' : ''}`} style={{ '--spx-bg': bg, '--spx-ink': ink, '--spx-accent': b.colors.primary || ink }}>
      <div className="wrap spx-hero-inner">
        <div className="spx-hero-copy">
          {eyebrow}
          <h1 className="spx-title">{b.name}</h1>
          <p className="spx-host">{b.host}{b.siteTitle ? <span> · {b.siteTitle}</span> : null}</p>
          {actions ? <div className="spx-actions">{actions}</div> : null}
        </div>
        {b.score ? (
          <div className="spx-grade" aria-label={`Audit grade ${b.score.grade}, ${b.score.overall} out of 100`}>
            <b>{b.score.grade}</b>
            <span>{b.score.overall}/100 audit</span>
          </div>
        ) : null}
      </div>
      <ol className="spx-palette" aria-label="Colours by how often the page uses them">
        {palette.map((c, i) => (
          <li key={c.hex} style={{ flexGrow: c.weight, background: c.hex, color: inkOn(c.hex), '--i': i }}>
            <span>{c.label ? `${c.label} ` : ''}{c.hex}</span>
          </li>
        ))}
      </ol>
      <div className="wrap">
        <dl className="spx-stats">
          {stats.map(([v, label]) => (
            <div key={label}><dt>{label}</dt><dd data-count={v}>{n(v)}</dd></div>
          ))}
          {b.elements ? <div><dt>elements read</dt><dd>{n(b.elements)}</dd></div> : null}
        </dl>
      </div>
    </section>
  );
}

export function SpecimenSections({ b }) {
  const items = [['spx-colour', 'Colour'], ['spx-type', 'Type']];
  if (b.spacing.length || b.radii.length) items.push(['spx-space', 'Space']);
  if (b.motion.easings.length || b.motion.durations.length) items.push(['spx-motion', 'Motion']);
  if (b.components.length) items.push(['spx-parts', 'Components']);
  if (b.score) items.push(['spx-audit', 'Audit']);
  items.push(['downloads', 'Files']);
  return <SpecimenNav items={items} />;
}

const ratioOf = (v) => parseFloat(String(v));

function grade(ratio) {
  const r = ratioOf(ratio);
  if (r >= 7) return ['AAA', 'is-aaa'];
  if (r >= 4.5) return ['AA', 'is-aa'];
  if (r >= 3) return ['AA large', 'is-large'];
  return ['Fails', 'is-fail'];
}

export function SpecimenColour({ b }) {
  const palette = paletteOf(b);
  const total = palette.reduce((s, c) => s + c.count, 0);
  const pairs = [...b.a11y.failing, ...b.a11y.passing].slice(0, 8);
  return (
    <section className="spx-sec" id="spx-colour" aria-labelledby="spx-colour-h">
      <div className="wrap">
        <header className="spx-head">
          <h2 id="spx-colour-h">Colour</h2>
          <p>{palette.length} colours measured on the rendered page. The bar is each colour&rsquo;s share of everything painted; click any swatch to copy it.</p>
        </header>
        <div className="spx-share" data-reveal aria-hidden>
          {palette.map((c) => <i key={c.hex} style={{ flexGrow: c.count, background: c.hex }} title={`${c.hex} · ${Math.round((100 * c.count) / total)}%`} />)}
        </div>
        {b.colors.roles.length ? (
          <ul className="spx-roles" data-reveal>
            {b.colors.roles.map((r) => (
              <li key={r.role} style={{ background: r.hex, color: inkOn(r.hex) }}>
                <span className="spx-role">{r.role === 'Primary' && b.colors.roles.some((x) => x.role === 'Brand') ? 'Action' : r.role}</span>
                <CopyHex hex={r.hex} />
                {r.count ? <small>{n(r.count)} uses</small> : null}
              </li>
            ))}
          </ul>
        ) : null}
        <ul className="spx-neutrals" data-reveal>
          {b.colors.neutrals.slice(0, b.colors.neutrals.length > 6 ? 12 : 6).map((c) => (
            <li key={c.hex}>
              <span style={{ background: c.hex }} />
              <CopyHex hex={c.hex} />
              <small>{n(c.count)} uses</small>
            </li>
          ))}
        </ul>
        {pairs.length ? (
          <>
            <h3 className="spx-sub">Text on background{b.a11y.score !== null ? `, ${b.a11y.score}% of pairs pass WCAG AA` : ''}</h3>
            <ul className="spx-pairs" data-reveal>
              {pairs.map((p, i) => {
                const [label, cls] = grade(p.ratio);
                return (
                  <li key={i} style={{ background: p.bg, color: p.fg }}>
                    <b>Aa</b>
                    <span className={`spx-badge ${cls}`}>{label}</span>
                    <small style={{ color: p.fg }}>{ratioOf(p.ratio)}:1 · {p.fg} on {p.bg}</small>
                  </li>
                );
              })}
            </ul>
          </>
        ) : null}
      </div>
    </section>
  );
}

export function SpecimenType({ b }) {
  const family = b.fonts[0]?.family;
  const stack = `${family ? `"${family}", ` : ''}${b.fonts[0]?.kind === 'serif' ? 'Georgia, serif' : 'system-ui, sans-serif'}`;
  const scale = b.typeScale.slice(0, 9).map((t) => ({ px: t.px, weight: t.weight, lineHeight: t.lineHeight, letterSpacing: t.letterSpacing, usedOn: t.usedOn }));
  return (
    <section className="spx-sec" id="spx-type" aria-labelledby="spx-type-h">
      <div className="wrap">
        <header className="spx-head">
          <h2 id="spx-type-h">Type</h2>
          <p>
            {b.fonts.map((f, i) => <span key={f.family}>{i ? ', ' : ''}<b>{f.family}</b> ({f.kind}, {n(f.count)} elements)</span>)}.
            {b.body ? ` Body text is ${b.body.size} at weight ${b.body.weight}.` : ''} Shown in your browser&rsquo;s copy of the face when you have it.
          </p>
        </header>
        <div className="spx-faces" data-reveal>
          {b.fonts.slice(0, 3).map((f) => (
            <div key={f.family} className="spx-face">
              <span style={{ fontFamily: `"${f.family}", ${f.kind === 'mono' ? 'ui-monospace, monospace' : f.kind === 'serif' ? 'Georgia, serif' : 'system-ui, sans-serif'}` }}>Aa</span>
              <b>{f.family}</b>
              <small>{f.kind} · {f.use === 'all' ? 'most text' : f.use}</small>
            </div>
          ))}
          {b.weights.length ? (
            <div className="spx-weights">
              {b.weights.slice(0, 6).map((w) => <span key={w.weight} style={{ fontFamily: stack, fontWeight: w.weight }}>{w.weight}</span>)}
            </div>
          ) : null}
        </div>
        <TypeTester stack={stack} scale={scale} brand={b.name} />
      </div>
    </section>
  );
}

export function SpecimenSpace({ b }) {
  if (!b.spacing.length && !b.radii.length) return null;
  const max = Math.max(...b.spacing, 1);
  return (
    <section className="spx-sec" id="spx-space" aria-labelledby="spx-space-h">
      <div className="wrap">
        <header className="spx-head">
          <h2 id="spx-space-h">Space and corners</h2>
          <p>{b.spacing.length} spacing steps and {b.radii.length} corner radii{b.shadowCount ? `, with ${b.shadowCount} distinct shadows` : ''}.</p>
        </header>
        <div className="spx-space-grid">
          {b.spacing.length ? (
            <ol className="spx-ruler" data-reveal>
              {b.spacing.slice(0, 14).map((v, i) => (
                <li key={v} style={{ '--i': i }}>
                  <span className="spx-ruler-v">{v}</span>
                  <i style={{ width: `${Math.max(2, (v / max) * 100)}%` }} />
                </li>
              ))}
            </ol>
          ) : null}
          {b.radii.length ? (
            <ul className="spx-corners" data-reveal data-keep-radius>
              {b.radii.slice(0, 8).map((r, i) => (
                <li key={`${r.value}-${i}`}>
                  <span style={{ borderTopLeftRadius: Math.min(r.value, 64), borderColor: b.colors.primary || 'var(--navy)' }} />
                  <small>{r.value >= 999 ? 'pill' : `${r.value}px`}</small>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </section>
  );
}

const KEYWORD_EASE = { ease: [0.25, 0.1, 0.25, 1], 'ease-in': [0.42, 0, 1, 1], 'ease-out': [0, 0, 0.58, 1], 'ease-in-out': [0.42, 0, 0.58, 1], linear: [0, 0, 1, 1] };
function bezier(value) {
  const v = String(value || '').trim();
  if (KEYWORD_EASE[v]) return KEYWORD_EASE[v];
  const m = v.match(/cubic-bezier\(\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\)/);
  return m ? m.slice(1, 5).map(Number) : null;
}

// Each easing drawn as its curve, with a dot that runs it: across at an even
// pace, up at the brand's easing, so the dot traces the line.
export function SpecimenMotion({ b, labHref }) {
  const { easings, durations, feel } = b.motion;
  if (!easings.length && !durations.length) return null;
  const md = durations.find((d) => d.name === 'md')?.ms || durations.at(-1)?.ms || 300;
  return (
    <section className="spx-sec" id="spx-motion" aria-labelledby="spx-motion-h">
      <div className="wrap">
        <header className="spx-head">
          <h2 id="spx-motion-h">Motion</h2>
          <p>{feel ? `The motion reads as ${feel}. ` : ''}Each curve is drawn from the page&rsquo;s own transitions; the dot runs it at three times the real duration so you can see it.{labHref ? <> <a href={labHref} target="_blank" rel="noreferrer">Open the full Motion Lab</a>.</> : null}</p>
        </header>
        <div className="spx-motion-grid">
          {easings.slice(0, 4).map((e) => {
            const p = bezier(e.value);
            if (!p) return null;
            const [x1, y1, x2, y2] = p;
            const d = `M0,100 C${x1 * 100},${100 - y1 * 100} ${x2 * 100},${100 - y2 * 100} 100,0`;
            return (
              <figure key={e.family} className="spx-ease" data-reveal style={{ '--ez': `cubic-bezier(${x1}, ${y1}, ${x2}, ${y2})`, '--ez-d': `${Math.max(900, md * 3)}ms` }}>
                <div className="spx-ease-plot">
                  <svg viewBox="-4 -4 108 108" preserveAspectRatio="none" aria-hidden>
                    <path d="M0,100 L100,0" className="spx-ease-lin" />
                    <path d={d} className="spx-ease-curve" pathLength="1" />
                  </svg>
                  <span className="spx-ease-x"><span className="spx-ease-y"><i /></span></span>
                </div>
                <figcaption><b>{e.family}</b><code>{e.value}</code><small>{n(e.uses)} transitions</small></figcaption>
              </figure>
            );
          })}
          {durations.length ? (
            <div className="spx-durations" data-reveal>
              {durations.map((dur) => (
                <div key={dur.name} style={{ '--ms': `${dur.ms}ms` }}>
                  <span className="spx-dur-bar"><i /></span>
                  <b>{dur.ms}ms</b><small>{dur.name}</small>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export function SpecimenParts({ b }) {
  if (!b.components.length) return null;
  const max = Math.max(...b.components.map((c) => c.count || 0), 1);
  return (
    <section className="spx-sec" id="spx-parts" aria-labelledby="spx-parts-h">
      <div className="wrap">
        <header className="spx-head">
          <h2 id="spx-parts-h">Components</h2>
          <p>What the page is built from, counted in the rendered DOM.</p>
        </header>
        <ul className="spx-parts" data-reveal>
          {b.components.slice(0, 8).map((c) => (
            <li key={c.kind}>
              <b data-count={c.count}>{n(c.count)}</b>
              <span>{c.kind}</span>
              <i style={{ '--w': `${(100 * (c.count || 0)) / max}%`, background: b.colors.primary || 'var(--purple-btn)' }} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function SpecimenAudit({ b }) {
  if (!b.score) return null;
  return (
    <section className="spx-sec" id="spx-audit" aria-labelledby="spx-audit-h">
      <div className="wrap spx-audit">
        <div className="spx-audit-grade">
          <h2 id="spx-audit-h">Audit</h2>
          <p className="spx-audit-num"><b data-count={b.score.overall}>{b.score.overall}</b><span>/100 · grade {b.score.grade}</span></p>
          <p>How consistently {b.host} uses its own values. <a href="/guides/design-system-audit">How the audit works</a>.</p>
        </div>
        <div>
          <ul className="spx-bars" data-reveal>
            {b.score.categories.map((c) => (
              <li key={c.name}>
                <span>{c.name}</span>
                <i style={{ '--w': `${c.score}%` }} />
                <b>{c.score}</b>
              </li>
            ))}
          </ul>
          {b.score.issues.length ? (
            <ul className="spx-issues">{b.score.issues.map((i) => <li key={i}>{i}</li>)}</ul>
          ) : null}
        </div>
      </div>
    </section>
  );
}
