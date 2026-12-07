import CopyCmd from '../../components/CopyCmd';
import Art from '../../components/Art';
import { pageMeta } from '../../../lib/seo/meta.js';
import JsonLd from '../../components/marketing/JsonLd';
import { breadcrumbLd } from '../../../lib/marketing/schema.js';
import { SITE_URL } from '../../seo-config';

const TITLE = 'designlang vs design-extractor.com: an open-source alternative';
const DESCRIPTION = "designlang and design-extractor.com compared. Both write DESIGN.md; designlang is MIT licensed, needs no signup and adds DTCG, Tailwind, shadcn and MCP.";

export const metadata = pageMeta({
  title: TITLE,
  description: DESCRIPTION,
  path: '/vs/design-extractor',
  ownImage: true,
  keywords: [
    'designlang vs design-extractor.com',
    'design-extractor.com alternative',
    'design extractor alternative',
    'open source design extractor',
    'free design extractor',
    'best design extractor 2026',
    'design extractor cli',
    'design-extractor.com vs designlang',
    'designextractor alternative',
  ],
});

const ROWS = [
  ['DESIGN.md (single-file, 8-section, YAML front matter)',     true,  true,  'They invented this format. We emit it too.'],
  ['Account / email signup required',                            false, true,  'They gate behind email.'],
  ['Published price',                                             true,  false, 'Free vs. undisclosed.'],
  ['CLI',                                                         true,  false, 'npx designlang <url> — no signup, scriptable.'],
  ['MCP server (Claude Code / Cursor / Windsurf)',                true,  false, 'Editor reads the extraction as a live resource.'],
  ['DTCG W3C tokens',                                             true,  false, 'Industry-standard token spec.'],
  ['Tailwind + CSS vars + React/Vue/Svelte themes',               true,  false, 'Generated alongside the markdown.'],
  ['iOS / Android / Flutter / WordPress',                         true,  false, 'Multi-platform emitters.'],
  ['Figma variables + Figma plugin',                              true,  false, 'Figma-side import takes one click.'],
  ['Component anatomy (typed React stubs)',                       true,  false, 'Variant × size × state matrices, typed.'],
  ['Voice extraction (tone, CTA verbs, heading style)',           true,  false, 'The words that match the paint.'],
  ['Motion tokens + scripted WebM replay',                        true,  false, 'Transitions and keyframes captured.'],
  ['Brand-book PDF (chapter breaks, footers, attached tokens)',   true,  false, 'New in v12.11.'],
  ['CI drift bot (PR comment + scored tokens)',                   true,  false, 'designlang ci. Works in any CI.'],
  ['Clone — runnable Next.js repo from a URL',                    true,  false, 'designlang clone. One command, real project.'],
  ['Local studio (clickable swatches, zero account)',             true,  false, 'designlang studio → localhost:4837.'],
  ['Open source',                                                  true,  false, 'github.com/Manavarya09/design-extract.'],
];

export default function Vs() {
  return (
    <main>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@graph': [
          { '@type': 'WebPage', '@id': `${SITE_URL}/vs/design-extractor`, url: `${SITE_URL}/vs/design-extractor`, name: TITLE, description: DESCRIPTION, isPartOf: { '@id': `${SITE_URL}/#website` }, about: { '@id': `${SITE_URL}/#software` } },
          breadcrumbLd([['designlang', '/'], ['Compare', '/compare'], ['vs design-extractor.com', '/vs/design-extractor']]),
        ],
      }} />
      <section className="pg-hero">
        <div className="wrap pg-hero-grid">
          <div>
            <span className="count-pill">vs design-extractor.com</span>
            <h1 className="h1" style={{ marginTop: 18 }}>
              They sell the spec. We <strong>ship</strong> the <span className="script">system</span>.
            </h1>
            <p className="lede">
              <a href="https://www.design-extractor.com" rel="nofollow noopener" className="gb-link">design-extractor.com</a>{' '}
              ships a one-file DESIGN.md for AI coding agents: clever positioning, single artifact.
              designlang ships DESIGN.md too, plus everything you actually need to <em>build</em> the design.
            </p>
          </div>
          <Art name="compare" priority />
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <header className="pg-section-head">
            <div>
              <h2 className="h2">Feature <strong>comparison</strong></h2>
              <p className="lede">Checked 2026-04-25. Open a PR if anything here is wrong.</p>
            </div>
            <span className="count-pill">{ROWS.length} capabilities</span>
          </header>
          <div className="card cmp-card">
            <div style={{ overflowX: 'auto' }}>
              <table className="cmp">
                <thead>
                  <tr>
                    <th scope="col">Capability</th>
                    <th scope="col" style={{ textAlign: 'center', width: 130 }}>designlang</th>
                    <th scope="col" style={{ textAlign: 'center', width: 160 }}>design-extractor</th>
                    <th scope="col">Note</th>
                  </tr>
                </thead>
                <tbody>
                  {ROWS.map(([cap, us, them, note]) => (
                    <tr key={cap}>
                      <th scope="row">{cap}</th>
                      <td style={{ textAlign: 'center' }}><Mark on={us} /></td>
                      <td style={{ textAlign: 'center' }}><Mark on={them} /></td>
                      <td className="muted" style={{ fontSize: 14 }}>{note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingBottom: 8 }}>
        <div className="wrap">
          <div className="cta-band" data-reveal>
            <div>
              <h2>Run them both. <strong>Decide</strong> for yourself.</h2>
              <p>No signup, no API key. The whole CLI lives behind <code className="kbd">npx</code>.</p>
            </div>
            <div className="cta-band-actions">
              <CopyCmd cmd="npx designlang stripe.com" hint="" />
              <a href="/docs/getting-started" className="btn-pill">
                Get started
                <span className="btn-pill-arrow" aria-hidden>
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 14 14 4M6 4h8v8" /></svg>
                </span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

function Mark({ on }) {
  return on ? (
    <span className="cmp-mark is-yes"><svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M2.5 7.5 5.5 10.5 11.5 3.5" /></svg><span className="visually-hidden">Yes</span></span>
  ) : (
    <span className="cmp-mark is-no"><svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="M3 7h8" /></svg><span className="visually-hidden">No</span></span>
  );
}
