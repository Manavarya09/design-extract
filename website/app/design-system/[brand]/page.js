import { notFound } from 'next/navigation';
import { publishedBrands, getBrand, brandSummary, contrast } from '../../../lib/brands/brands.js';
import { brandLd, faqLd } from '../../../lib/marketing/schema.js';
import { brandMeta, brandFaq, cssSnippet } from '../../../lib/brands/copy.js';
import JsonLd from '../../components/marketing/JsonLd';
import Crumbs from '../../components/marketing/Crumbs';
import PillLink from '../../components/marketing/PillLink';
import Faq from '../../components/marketing/Faq';
import '../../marketing.css';
import '../ds.css';

export const dynamicParams = false;

export function generateStaticParams() {
  return publishedBrands().map((b) => ({ brand: b.page }));
}

export async function generateMetadata({ params }) {
  const { brand } = await params;
  const b = getBrand(brand);
  return b ? brandMeta(b) : {};
}

const fmtDate = (iso) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : null);
const n = (v) => Number(v).toLocaleString('en-US');

function Swatch({ hex, label, sub }) {
  return (
    <li className="dsx-swatch">
      <span className="dsx-chip" style={{ background: hex }} aria-hidden />
      {label ? <b>{label}</b> : null}
      <code>{hex}</code>
      {sub ? <small>{sub}</small> : null}
    </li>
  );
}

export default async function BrandPage({ params }) {
  const { brand } = await params;
  const b = getBrand(brand);
  if (!b) notFound();
  const all = publishedBrands();
  const similar = b.similar.map((p) => all.find((x) => x.page === p)).filter(Boolean);
  const meta = brandMeta(b);
  const faq = brandFaq(b);
  const date = fmtDate(b.generatedAt);
  const art = [...b.colors.roles.map((r) => r.hex), ...b.colors.neutrals.map((x) => x.hex)].slice(0, 8);
  const maxSpace = Math.max(...b.spacing, 1);
  const retheme = `/retheme?site=${encodeURIComponent(b.host)}`;

  return (
    <main>
      <JsonLd data={brandLd(b, { title: meta.title, description: meta.description })} />
      <JsonLd data={{ '@context': 'https://schema.org', ...faqLd(faq) }} />

      <section className="pg-hero">
        <div className="wrap pg-hero-grid">
          <div>
            <Crumbs items={[['Design systems', '/design-systems'], [b.name]]} />
            <h1 className="h1">{b.name} <strong>design system</strong></h1>
            <p className="lede">{brandSummary(b)}</p>
            <div className="dsx-meta">
              {date ? <span className="count-pill">Captured {date}</span> : null}
              <span className="count-pill">{b.theme === 'dark' ? 'Dark UI' : 'Light UI'}</span>
              {b.elements ? <span className="count-pill">{n(b.elements)} elements read</span> : null}
            </div>
            <div className="pg-hero-cta">
              <PillLink href={retheme}>Use this design system in your app</PillLink>
              <a href="#downloads" className="btn">Download tokens</a>
            </div>
          </div>
          <div className="dsx-hero-art" aria-hidden>
            {art.map((hex, i) => <span key={hex + i} style={{ background: hex }} />)}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 32 }}>
        <div className="wrap">
          <nav className="dsx-jump" aria-label="On this page">
            <a href="#colors">Colors</a>
            <a href="#fonts">Fonts and type scale</a>
            {b.spacing.length || b.radii.length ? <a href="#spacing">Spacing and radii</a> : null}
            {b.motion.durations.length || b.motion.easings.length ? <a href="#motion">Motion</a> : null}
            {b.score ? <a href="#audit">Audit</a> : null}
            <a href="#downloads">Downloads</a>
          </nav>
        </div>
      </section>

      <section className="section dsx-group" id="colors">
        <div className="wrap">
          <header className="pg-section-head">
            <div>
              <h2 className="h2">{b.name} <strong>colors</strong></h2>
              <p className="lede">The brand roles and neutrals {b.host} renders, with how many elements use each one.</p>
            </div>
          </header>
          <div className="dsx-grid">
            {b.colors.roles.length ? (
              <div className="dsx-card tone-purple">
                <h3>Brand colors</h3>
                <ul className="dsx-swatches">
                  {b.colors.roles.map((r) => <Swatch key={r.role} hex={r.hex} label={r.role} sub={r.count ? `${n(r.count)} uses` : null} />)}
                </ul>
              </div>
            ) : null}
            {b.colors.neutrals.length ? (
              <div className="dsx-card">
                <h3>Neutrals</h3>
                <ul className="dsx-swatches">
                  {b.colors.neutrals.slice(0, 10).map((c) => <Swatch key={c.hex} hex={c.hex} sub={c.count ? `${n(c.count)} uses` : null} />)}
                </ul>
              </div>
            ) : null}
            {b.colors.backgrounds.length ? (
              <div className="dsx-card">
                <h3>Backgrounds</h3>
                <ul className="dsx-swatches">{b.colors.backgrounds.slice(0, 8).map((hex) => <Swatch key={hex} hex={hex} />)}</ul>
              </div>
            ) : null}
            {b.colors.text.length ? (
              <div className="dsx-card">
                <h3>Text colors</h3>
                <ul className="dsx-swatches">
                  {b.colors.text.slice(0, 8).map((hex) => <Swatch key={hex} hex={hex} sub={b.colors.bg ? `${contrast(hex, b.colors.bg)}:1 on ${b.colors.bg}` : null} />)}
                </ul>
              </div>
            ) : null}
            {b.a11y.failing.length || b.a11y.passing.length ? (
              <div className="dsx-card is-wide">
                <h3>Contrast checks (WCAG 2.1)</h3>
                <p>Text and background pairs found together on the page{b.a11y.score !== null ? `; ${b.a11y.score}% of them pass` : ''}.</p>
                <div className="dsx-table-wrap">
                  <table className="dsx-table">
                    <thead><tr><th scope="col">Text</th><th scope="col">Background</th><th scope="col">Ratio</th><th scope="col">Result</th></tr></thead>
                    <tbody>
                      {[...b.a11y.failing.map((p) => ({ ...p, level: 'Fails AA' })), ...b.a11y.passing].slice(0, 8).map((p, i) => (
                        <tr key={i}><td><code>{p.fg}</code></td><td><code>{p.bg}</code></td><td>{p.ratio}</td><td>{p.level}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <section className="section dsx-group" id="fonts">
        <div className="wrap">
          <header className="pg-section-head">
            <div>
              <h2 className="h2">{b.name} <strong>fonts</strong> and type scale</h2>
              <p className="lede">Every font family and size in use, read from computed styles rather than the CSS source.</p>
            </div>
          </header>
          <div className="dsx-grid">
            <div className="dsx-card is-third tone-lime">
              <h3>Font families</h3>
              <ul className="dsx-list">
                {b.fonts.map((f) => <li key={f.family}><strong>{f.family}</strong>: {f.kind}, {f.use === 'all' ? 'most text' : f.use} ({n(f.count)} elements)</li>)}
              </ul>
              {b.body ? <p>Body text: {b.body.size} at weight {b.body.weight}, line height {b.body.lineHeight}.</p> : null}
              {b.weights.length ? <p>Weights in use: {b.weights.map((w) => w.weight).join(', ')}.</p> : null}
            </div>
            <div className="dsx-card is-2of3">
              <h3>Type scale</h3>
              <div className="dsx-table-wrap">
                <table className="dsx-table">
                  <thead><tr><th scope="col">Size</th><th scope="col">Weight</th><th scope="col">Line height</th><th scope="col">Tracking</th><th scope="col">Used on</th></tr></thead>
                  <tbody>
                    {b.typeScale.slice(0, 12).map((t) => (
                      <tr key={`${t.px}-${t.weight}`}><td>{t.px}px</td><td>{t.weight}</td><td>{t.lineHeight}</td><td>{t.letterSpacing}</td><td>{t.usedOn}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </section>

      {b.spacing.length || b.radii.length ? (
        <section className="section dsx-group" id="spacing">
          <div className="wrap">
            <header className="pg-section-head">
              <div><h2 className="h2">Spacing and <strong>radii</strong></h2></div>
            </header>
            <div className="dsx-grid">
              {b.spacing.length ? (
                <div className="dsx-card">
                  <h3>Spacing scale</h3>
                  <ul className="dsx-bars">
                    {b.spacing.slice(0, 14).map((v) => <li key={v}>{v}px<span style={{ width: `${Math.max(1, (v / maxSpace) * 100)}%` }} /></li>)}
                  </ul>
                </div>
              ) : null}
              {b.radii.length ? (
                <div className="dsx-card tone-purple">
                  <h3>Corner radii</h3>
                  <ul className="dsx-radii">
                    {b.radii.slice(0, 9).map((r, i) => <li key={`${r.value}-${i}`}><span style={{ borderRadius: Math.min(r.value, 28) }} />{r.value >= 999 ? 'pill' : `${r.value}px`}</li>)}
                  </ul>
                  <p>{b.roundness === 'pill' ? 'Pill-shaped controls are a large share of the rounded elements.' : b.roundness === 'sharp' ? 'Corners stay small across the page.' : 'Medium radii lead, with a few larger ones.'}{b.shadowCount ? ` ${b.shadowCount} distinct box shadows.` : ''}</p>
                </div>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}

      {b.motion.durations.length || b.motion.easings.length ? (
        <section className="section dsx-group" id="motion">
          <div className="wrap">
            <header className="pg-section-head">
              <div><h2 className="h2"><strong>Motion</strong></h2>{b.motion.feel ? <p className="lede">The motion reads as {b.motion.feel}.</p> : null}</div>
            </header>
            <div className="dsx-grid">
              {b.motion.durations.length ? (
                <div className="dsx-card">
                  <h3>Durations</h3>
                  <ul className="dsx-list">{b.motion.durations.map((d) => <li key={d.name}><code>{d.name}</code>: {d.ms}ms</li>)}</ul>
                </div>
              ) : null}
              {b.motion.easings.length ? (
                <div className="dsx-card tone-lime">
                  <h3>Easing</h3>
                  <ul className="dsx-list">{b.motion.easings.map((e) => <li key={e.family}><strong>{e.family}</strong> ({e.uses} uses): <code>{e.value}</code></li>)}</ul>
                </div>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}

      {b.score ? (
        <section className="section dsx-group" id="audit">
          <div className="wrap">
            <header className="pg-section-head">
              <div>
                <h2 className="h2">Design system <strong>audit</strong></h2>
                <p className="lede">designlang scores how consistently a site uses its own values. <a href="/guides/design-system-audit">How the audit works</a>.</p>
              </div>
            </header>
            <div className="dsx-grid">
              <div className="dsx-card is-third tone-navy">
                <h3>Overall</h3>
                <div className="dsx-score"><strong>{b.score.overall}</strong><span>/100, grade {b.score.grade}</span></div>
                {b.components.length ? <p>Components found: {b.components.slice(0, 6).map((c) => `${c.kind.toLowerCase()} (${c.count})`).join(', ')}.</p> : null}
              </div>
              <div className="dsx-card is-2of3">
                <h3>By category</h3>
                <div className="dsx-table-wrap">
                  <table className="dsx-table">
                    <tbody>{b.score.categories.map((c) => <tr key={c.name}><th scope="row">{c.name}</th><td>{c.score}/100</td></tr>)}</tbody>
                  </table>
                </div>
                {b.score.issues.length ? <ul className="dsx-list">{b.score.issues.map((i) => <li key={i}>{i}</li>)}</ul> : null}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      <section className="section dsx-group" id="downloads">
        <div className="wrap">
          <header className="pg-section-head">
            <div>
              <h2 className="h2">Download the <strong>tokens</strong></h2>
              <p className="lede">The files designlang wrote for {b.host}. Run it yourself for a fresh read: <code>npx designlang {b.host}</code>.</p>
            </div>
          </header>
          <div className="dsx-grid">
            <div className="dsx-card is-wide">
              <ul className="dsx-downloads">
                {b.downloads.map((d) => (
                  <li key={d.key}><a href={d.href} download>{d.label}<small>{d.href.split('.').pop()}</small></a></li>
                ))}
              </ul>
            </div>
            <div className="dsx-card is-wide tone-purple">
              <h3>The core values as CSS variables</h3>
              <pre className="dsx-pre" tabIndex={0}><code>{cssSnippet(b)}</code></pre>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="cta-band" data-reveal>
            <div>
              <h2>Use the {b.name} look in <strong>your app</strong></h2>
              <p>Retheme opens a pull request that maps these tokens onto your Tailwind or shadcn theme. Brand Guard keeps Cursor and Claude on it afterwards.</p>
            </div>
            <div className="cta-band-actions">
              <PillLink href={retheme}>Retheme my repo</PillLink>
              <a href="/guard" className="btn">Brand Guard</a>
            </div>
          </div>
        </div>
      </section>

      {similar.length ? (
        <section className="section">
          <div className="wrap">
            <header className="pg-section-head">
              <div><h2 className="h2">Brands with a <strong>similar design</strong></h2></div>
              <a href="/design-systems" className="btn btn-sm">All design systems</a>
            </header>
            <div className="dsx-similar">
              {similar.map((s) => (
                <a key={s.page} href={`/design-system/${s.page}`} className="dsx-brand">
                  <span className="dsx-brand-sw" aria-hidden>{[s.colors.primary, ...s.colors.neutrals.slice(0, 3).map((x) => x.hex)].filter(Boolean).map((h, i) => <span key={h + i} style={{ background: h }} />)}</span>
                  <h3>{s.name} design system</h3>
                  <p>{s.theme === 'dark' ? 'Dark' : 'Light'} UI{s.fonts[0] ? `, ${s.fonts[0].family}` : ''}{s.colors.primary ? `, ${s.colors.primary}` : ''}</p>
                </a>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="section" id="faq">
        <div className="wrap mk-two">
          <h2 className="h2">Quick <strong>answers</strong></h2>
          <Faq items={faq} />
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <p className="mk-note">
            Measured from the public pages of {b.host}{date ? ` on ${date}` : ''}. {b.name} is a trademark of its owner; designlang is not affiliated with it. More: <a href={`/gallery/${b.slug}`}>the full {b.name} brand kit</a>, the <a href="/guides/extract-design-tokens-from-website">token extraction guide</a> and the <a href={`/design-system/${b.page}.md`}>markdown version of this page</a>.
          </p>
        </div>
      </section>
    </main>
  );
}
