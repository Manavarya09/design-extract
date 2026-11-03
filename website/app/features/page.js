import CopyCmd from '../components/CopyCmd';
import { TokensIllustration } from '../components/Illustrations';
import FeatureArt from '../components/marketing/FeatureArt';
import JsonLd from '../components/marketing/JsonLd';
import { featureList, getFeature } from '../../lib/marketing/features.js';
import { jobList, DEPTH } from '../../lib/marketing/jobs.js';
import { JobGlyph } from '../components/onboarding/JobGlyph';
import '../components/onboarding/onboarding.css';
import { breadcrumbLd } from '../../lib/marketing/schema.js';
import { SITE_URL } from '../seo-config';
import '../marketing.css';

export const metadata = {
  title: 'Features — designlang',
  description:
    'designlang, grouped by the three jobs it does: re-theme your app to any site’s design, keep your AI on-brand with Brand Guard, and know when a competitor changes. Plus the depth inside every report and the free CLI.',
  alternates: { canonical: 'https://designlang.app/features' },
  openGraph: { title: 'Features — designlang', description: 'Every designlang feature, grouped under the three jobs it does.' },
};

const GROUPS = [
  {
    title: 'Extractors',
    body: 'Nine extractors run against any URL — they read what your browser actually sees.',
    items: [
      ['palette',     'All colours from computed styles, deduped, named, with primary inferred from frequency × position × contrast.'],
      ['typography',  'Font families, weights, sizes, line-heights, letter-spacing — flagged primitive, semantic, or composite.'],
      ['spacing',     'Margin / padding / gap rhythm, snapped to a base scale and quantised to the nearest token.'],
      ['shadows',     'Box-shadows captured layer-by-layer with offset, blur, spread, alpha — emit as DTCG composite tokens.'],
      ['borders',     'Radius scale, border styles and widths — recovered from real DOM, not guessed from a class name.'],
      ['motion',      'Transitions and keyframe animations: durations, easing curves, stagger.'],
      ['anatomy',     'Components clustered by structural similarity. Slots, props and variants typed.'],
      ['voice',       'Headline, subhead and CTA samples lifted from the page — your real product voice, not Lorem.'],
      ['a11y',        'WCAG contrast audit with the smallest hue-shift remediation that passes AA.'],
    ],
  },
  {
    title: 'Emitters',
    body: 'One run, every output. Pipe wherever your stack lives.',
    items: [
      ['DTCG',        'W3C Design Tokens Community Group format. Primitive · semantic · composite, fully linked.'],
      ['Tailwind',    'Drop-in tailwind.config.js with theme.extend wired to the extracted tokens.'],
      ['CSS vars',    ':root { --color-primary: … } — copy-paste into any project.'],
      ['Figma',       'Figma Variables JSON. Imports clean into Figma\'s native variables panel.'],
      ['shadcn/ui',   'shadcn theme.json with colours, radii and font-family already mapped.'],
      ['React/Vue',   'Theme objects for React, Vue and Svelte that read like you wrote them by hand.'],
      ['iOS',         'SwiftUI Color, Font and CGFloat scales. Builds straight into Xcode.'],
      ['Android',     'Jetpack Compose ColorScheme, Typography, Shapes — no manual translation.'],
      ['Flutter',     'Dart ThemeData with light + dark generated from the extracted pair.'],
      ['WordPress',   'A block theme.json with palette, type, spacing — drop in any wp-content/themes folder.'],
      ['PDF',         'A 13-chapter brand book PDF with chapter breaks, running footers, optional embedded tokens.'],
    ],
  },
  {
    title: 'Agent surface',
    body: 'Built for the editor, not just the terminal.',
    items: [
      ['MCP server',  'Stdio MCP for Claude Code, Cursor and Windsurf. Your editor speaks tokens natively.'],
      ['AGENTS.md',   'Auto-generated AGENTS.md / .cursorrules / Claude skills with the extracted system embedded.'],
      ['DESIGN.md',   'Single-file, 8-section spec — agent-readable, repo-checkable, badge-verifiable.'],
      ['Studio',      'Local browser studio. Inspect every token, every spec, every emitter output.'],
      ['CI drift',    'Snapshots tokens. Fails the build when your design system silently drifts.'],
      ['Permalinks',  'Every extraction gets a /x/<hash> permalink. Share without re-running.'],
    ],
  },
];

const TONES = {
  Extractors: ['tone-white', 'tone-white', 'tone-white'],
  Emitters: ['tone-purple', 'tone-white', 'tone-lime', 'tone-white', 'tone-grey', 'tone-purple'],
  'Agent surface': ['tone-navy', 'tone-navy', 'tone-navy'],
};

const JOB_TONES = { purple: 'fj-purple', lime: 'fj-lime', navy: 'fj-navy' };

function JobGroup({ job }) {
  const features = job.features.map(getFeature).filter(Boolean);
  return (
    <section className={`fj ${JOB_TONES[job.tone]}`} id={`job-${job.key}`} aria-labelledby={`fj-${job.key}`}>
      <header className="fj-head">
        <div>
          <span className="fj-name"><JobGlyph job={job.key} />{job.name}</span>
          <h2 id={`fj-${job.key}`} className="fj-h2">{job.title}</h2>
          <p className="fj-sum">{job.summary}</p>
        </div>
        <a href={job.href} className="btn-pill">{job.cta}<span className="btn-pill-arrow" aria-hidden><svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 14 14 4M6 4h8v8" /></svg></span></a>
      </header>
      <div className="fj-grid">
        {features.map((f) => (
          <a key={f.slug} href={`/features/${f.slug}`} className="fj-card">
            <FeatureArt slug={f.slug} className="fj-art" />
            <span className="fj-plan">{f.status === 'planned' ? 'Planned' : f.plan}</span>
            <h3>{f.name}</h3>
            <p>{f.summary}</p>
          </a>
        ))}
        {job.tools.map(([name, body]) => (
          <div key={name} className="fj-card fj-tool">
            <span className="fj-plan">In every project</span>
            <h3>{name}</h3>
            <p>{body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function Features() {
  const flagship = featureList();
  return (
    <main>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [breadcrumbLd([['designlang', '/'], ['Features', '/features']]), {
        '@type': 'ItemList', name: 'designlang Cloud features',
        itemListElement: flagship.map((f, i) => ({ '@type': 'ListItem', position: i + 1, name: f.name, url: `${SITE_URL}/features/${f.slug}` })),
      }] }} />
      <section className="pg-hero">
        <div className="wrap pg-hero-grid">
          <div>
            <h1 className="h1">Every feature, under the job it does</h1>
            <p className="lede">
              designlang.app sells three jobs: re-theme your app to any site’s design, keep your AI on-brand, and know
              the moment a competitor changes. Each feature below serves one of them. The free CLI that reads the sites
              is at the bottom of the page.
            </p>
            <div className="pg-hero-cta">
              {jobList().map((j) => <a key={j.key} href={`#job-${j.key}`} className="btn">{j.title}</a>)}
            </div>
          </div>
          <div className="pg-art"><TokensIllustration /></div>
        </div>
      </section>

      <div className="wrap fj-list" id="cloud">
        {jobList().map((j) => <JobGroup key={j.key} job={j} />)}
      </div>

      <section className="section" id="depth" aria-labelledby="fd-title">
        <div className="wrap">
          <header className="pg-section-head">
            <div>
              <h2 id="fd-title" className="h2">Depth inside every report</h2>
              <p className="lede">Not separate products: every read carries these, whichever job it serves.</p>
            </div>
          </header>
          <dl className="fd-grid">
            {DEPTH.map(([name, body]) => <div key={name}><dt>{name}</dt><dd>{body}</dd></div>)}
          </dl>
        </div>
      </section>

      <section className="section" id="cli" aria-labelledby="fc-title">
        <div className="wrap">
          <header className="pg-section-head">
            <div>
              <h2 id="fc-title" className="h2">The free CLI</h2>
              <p className="lede">The reader behind all three jobs. MIT licensed, no account, every output format.</p>
            </div>
            <CopyCmd cmd="npx designlang stripe.com" hint="" />
          </header>
        </div>
      </section>

      {GROUPS.map((g) => (
        <section className="section fc-group" key={g.title} id={g.title === 'Agent surface' ? 'mcp' : g.title === 'Emitters' ? 'emitters' : undefined}>
          <div className="wrap">
            <header className="pg-section-head">
              <div>
                <h3 className="fc-h3">{g.title}</h3>
                <p className="lede">{g.body}</p>
              </div>
              <span className="count-pill">{g.items.length} items</span>
            </header>
            <div className="grid-3">
              {g.items.map(([tag, body], i) => {
                const tones = TONES[g.title];
                return (
                  <article key={tag} className={`tile ${tones[i % tones.length]}`}>
                    <span className="tile-chip">{tag}</span>
                    <p>{body}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      ))}

      <section className="section" style={{ paddingBottom: 8 }}>
        <div className="wrap">
          <div className="cta-band">
            <div>
              <h2>One command</h2>
              <p>Every output above lands in <code className="kbd">./design-extract-output</code> in seconds.</p>
            </div>
            <div className="cta-band-actions">
              <CopyCmd cmd="npx designlang stripe.com" hint="" />
              <a href="/watch" className="btn-pill">
                Try it live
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
