export const metadata = {
  title: 'Build — designlang',
  description:
    'Generate a working Next.js page in any brand. Paste a URL, give a prompt, get a runnable repo using the actually-extracted tokens, anatomy and voice — not a guess.',
  alternates: { canonical: 'https://designlang.app/build' },
  openGraph: {
    title: 'designlang · build',
    description: 'AI UI generator that uses *your* brand. Not a guess.',
  },
};

import { TokensIllustration } from '../components/Illustrations';

const TONES = ['tone-purple', 'tone-lime', 'tone-white', 'tone-grey', 'tone-white', 'tone-navy'];

const TEMPLATES = [
  { id: 'pricing',  title: 'Pricing page',     body: '3 tiers + comparison table + FAQ in the extracted brand.' },
  { id: 'landing',  title: 'Landing page',     body: 'Hero, features grid, testimonials, CTA — using the extracted voice.' },
  { id: 'docs',     title: 'Docs site',        body: 'Sidebar nav, prose layout, code blocks, all wired to the brand tokens.' },
  { id: 'dashboard', title: 'Dashboard skin',  body: 'Sidebar + topbar + stat cards + table — themed to the brand.' },
  { id: 'auth',     title: 'Auth flow',        body: 'Sign-in / sign-up / magic-link in the brand colour and type.' },
  { id: 'blog',     title: 'Blog index',       body: 'Card list + featured post + author chips, using the brand serif.' },
];

export default function BuildPage() {
  return (
    <main>
      <section className="pg-hero">
        <div className="wrap pg-hero-grid">
          <div>
            <span className="count-pill">Build &middot; early access</span>
            <h1 className="h1" style={{ marginTop: 18 }}>
              Generate UI in <span className="script">your</span> <strong>brand</strong>. Not a guess.
            </h1>
            <p className="lede">
              Paste a URL. Pick a template. designlang extracts the real tokens, anatomy and voice,
              then scaffolds a runnable Next.js page that looks like <em>you</em>, not generic AI slop.
            </p>
            <div className="pg-hero-cta">
              <a href="#templates" className="btn-pill">
                Pick a template
                <span className="btn-pill-arrow" aria-hidden>
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 14 14 4M6 4h8v8" /></svg>
                </span>
              </a>
              <a href="https://github.com/Manavarya09/design-extract/blob/main/src/clone.js" className="btn" target="_blank" rel="noreferrer">CLI version</a>
            </div>
          </div>
          <div className="pg-art tone-purple" data-reveal><TokensIllustration /></div>
        </div>
      </section>

      <section id="templates" className="section">
        <div className="wrap">
          <header className="pg-section-head">
            <div><h2 className="h2">Pick a <strong>template</strong></h2></div>
            <span className="count-pill">{TEMPLATES.length} templates</span>
          </header>
          <div className="grid-3">
            {TEMPLATES.map((t, i) => (
              <a key={t.id} href={`#cli-${t.id}`} className={`tile is-link ${TONES[i % TONES.length]}`} data-reveal style={{ '--i': i % 3 }}>
                <span className="tile-chip">{t.id}</span>
                <h3>{t.title}</h3>
                <p>{t.body}</p>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <header className="pg-section-head">
            <div>
              <h2 className="h2">Or run it from the <strong>CLI</strong></h2>
              <p className="lede">The hosted builder is in early access. The CLI version ships in v12.12.0 today.</p>
            </div>
          </header>
          <div className="card build-cli" data-reveal>
            <code className="build-cmd">npx designlang clone stripe.com --template pricing</code>
            <p>
              Outputs a runnable <code className="kbd">./stripe-com-clone/</code> directory:
              a Next.js 16 app with the Stripe palette wired into a Tailwind theme, the actual extracted
              type scale, the real CTA voice, and the picked template&rsquo;s layout.
            </p>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingBottom: 8 }}>
        <div className="wrap">
          <div className="cta-band tone-purple" data-reveal style={{ alignItems: 'flex-start' }}>
            <div>
              <h2>Why this beats v0, Subframe and Lovable for <strong>brand work</strong></h2>
              <ul className="build-list">
                <li>v0 and Lovable invent a palette. designlang reads the real one off the live site.</li>
                <li>Subframe needs a designer in their canvas. designlang needs a URL.</li>
                <li>Generic AI UI looks AI. UI built from real brand tokens looks like the brand.</li>
                <li>Output is a vanilla Next.js repo you can <code>git init</code> in, not a hosted-only artefact.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
