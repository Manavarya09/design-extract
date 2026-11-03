import CopyCmd from '../components/CopyCmd';
import { TokensIllustration } from '../components/Illustrations';

export const metadata = {
  title: 'Features — designlang',
  description:
    'Every capability behind designlang: extractors, emitters, MCP server, CSS health, WCAG remediation, brand books, drift CI.',
  alternates: { canonical: 'https://designlang.app/features' },
  openGraph: { title: 'Features — designlang', description: 'Everything designlang ships, on one page.' },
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

export default function Features() {
  return (
    <main>
      <section className="pg-hero">
        <div className="wrap pg-hero-grid">
          <div>
            <h1 className="h1">
              Everything designlang <strong>ships</strong>, <span className="script">free</span>.
            </h1>
            <p className="lede">
              Twenty-six capabilities in one CLI, with no API key or signup.
              Plug into Tailwind, shadcn, Figma, your iOS app, your build pipeline or your editor, from the same run.
            </p>
            <div className="pg-hero-cta">
              <a href="/watch" className="btn-pill">
                Watch it read a site
                <span className="btn-pill-arrow" aria-hidden>
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 14 14 4M6 4h8v8" /></svg>
                </span>
              </a>
              <a href="/gallery" className="btn">Browse the gallery</a>
            </div>
          </div>
          <div className="pg-art" data-reveal><TokensIllustration /></div>
        </div>
      </section>

      {GROUPS.map((g) => (
        <section className="section" key={g.title} id={g.title === 'Agent surface' ? 'mcp' : g.title === 'Emitters' ? 'emitters' : undefined}>
          <div className="wrap">
            <header className="pg-section-head">
              <div>
                <h2 className="h2">{g.title.includes(' ') ? <>{g.title.split(' ')[0]} <strong>{g.title.split(' ').slice(1).join(' ')}</strong></> : <strong>{g.title}</strong>}</h2>
                <p className="lede">{g.body}</p>
              </div>
              <span className="count-pill">{g.items.length} items</span>
            </header>
            <div className="grid-3">
              {g.items.map(([tag, body], i) => {
                const tones = TONES[g.title];
                return (
                  <article key={tag} className={`tile ${tones[i % tones.length]}`} data-reveal style={{ '--i': i % 3 }}>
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
          <div className="cta-band" data-reveal>
            <div>
              <h2>One <strong>command</strong>.</h2>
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
