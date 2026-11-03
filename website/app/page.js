import Theatre from './components/theatre/Theatre';
import RedditMarquee from './components/RedditMarquee';
import CopyCmd from './components/CopyCmd';
import BrandMarks from './components/BrandMarks';
import { ReadIllustration, TokensIllustration, PlatformsIllustration, EditorIllustration, ContrastIllustration, DriftIllustration } from './components/Illustrations';
import { FAQ } from './seo-config';
import { PLAN } from '../lib/plan.js';


// Real comments from r/ClaudeAI launch thread.
// https://www.reddit.com/r/ClaudeAI/comments/1sm23sp/
const REDDIT = [
  { sub: 'r/ClaudeAI', user: 'u/PewPewDiie', body: 'Is the background representative of the token burn and the ungodly amount of work this task seems like for the model?', up: 39, href: 'https://www.reddit.com/r/ClaudeAI/comments/1sm23sp/' },
  { sub: 'r/ClaudeAI', user: 'u/crypt0amat00r', body: 'Just turned this into an openclaw skill and tested it out. Works great! This is going to be super useful.', up: 17, href: 'https://www.reddit.com/r/ClaudeAI/comments/1sm23sp/' },
  { sub: 'r/ClaudeAI', user: 'u/BeginningReflection4', body: 'yeah I want that background as much as I want the tool lol', up: 16, href: 'https://www.reddit.com/r/ClaudeAI/comments/1sm23sp/' },
  { sub: 'r/ClaudeAI', user: 'u/Fidel___Castro', body: 'this is diabolical and will make so many companies unhappy, but I love it', up: 5, href: 'https://www.reddit.com/r/ClaudeAI/comments/1sm23sp/' },
  { sub: 'r/ClaudeAI', user: 'u/llufnam', body: 'This my friend is bloody awesome! Starred.', up: 4, href: 'https://www.reddit.com/r/ClaudeAI/comments/1sm23sp/' },
  { sub: 'r/ClaudeAI', user: 'u/crypt0amat00r', body: 'Yes! I have a dedicated "scraper" agent and this is the perfect addition to its skillset. Thank you!', up: 4, href: 'https://www.reddit.com/r/ClaudeAI/comments/1sm23sp/' },
];

// Real extractions from npx designlang <host>. Pre-rendered into
// /public/gallery/<slug>/ so each card opens the actual brand book.
const GALLERY = [
  { host: 'stripe.com',  slug: 'stripe-com',  primary: '#533afd', accent: '#e5edf5', bg: '#ffffff', grade: 'B'  },
  { host: 'linear.app',  slug: 'linear-app',  primary: '#5e6ad2', accent: '#e4f222', bg: '#08090a', grade: 'A'  },
  { host: 'vercel.com',  slug: 'vercel-com',  primary: '#0068d6', accent: '#52aeff', bg: '#fafafa', grade: 'A'  },
  { host: 'notion.so',   slug: 'notion-so',   primary: '#455dd3', accent: '#0075de', bg: '#ffffff', grade: 'A-' },
  { host: 'figma.com',   slug: 'figma-com',   primary: '#00b6ff', accent: '#e4ff97', bg: '#ffffff', grade: 'A'  },
  { host: 'apple.com',   slug: 'apple-com',   primary: '#0071e3', accent: '#f5f5f7', bg: '#ffffff', grade: 'A+' },
  { host: 'arc.net',     slug: 'arc-net',     primary: '#2702c2', accent: '#fffadd', bg: '#fffcec', grade: 'A'  },
  { host: 'spotify.com', slug: 'spotify-com', primary: '#1ed760', accent: '#346e4a', bg: '#121212', grade: 'A-' },
];

function Sparkle({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden fill="currentColor">
      <path d="M12 0c.6 6.2 5.8 11.4 12 12-6.2.6-11.4 5.8-12 12-.6-6.2-5.8-11.4-12-12C6.2 11.4 11.4 6.2 12 0Z" />
    </svg>
  );
}

function Arrow() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 14 14 4M6 4h8v8" />
    </svg>
  );
}

// Real values from the stripe.com read in public/gallery/stripe-com.
const STRIPE = {
  palette: [['#533afd', 'brand'], ['#061b31', 'text'], ['#e5edf5', 'surface'], ['#81b81a', 'accent']],
  spacing: [28, 32, 40, 48, 64],
};

function Hero() {
  return (
    <section className="hero">
      <div className="wrap">
        <div className="hero-grid">
          <div className="hero-copy">
            <h1 className="h1">
              Read any <span className="nowrap">site&rsquo;s<span className="hero-squiggle-anchor" aria-hidden>
                <svg className="hero-squiggle" viewBox="0 0 120 60" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 48C22 20 40 10 52 22s-6 30 12 26S96 22 110 10" />
                  <path d="M94 8l16 2-4 15" />
                </svg>
              </span></span>
              <br />
              <strong>design system</strong>
            </h1>
            <p className="lede">
              Paste a URL and a real browser reads its colours, type and spacing, then hands them
              back as tokens for Tailwind, Figma and your AI editor.
            </p>
            <div className="hero-cta">
              <a href="#demo" className="btn-pill">Read a site<span className="btn-pill-arrow"><Arrow /></span></a>
              <CopyCmd cmd="npx designlang stripe.com" />
            </div>
            <p className="hero-note">Your first live read here is free. The CLI is free and open source.</p>
          </div>

          <div className="hero-art" role="img" aria-label="What designlang read from stripe.com: its palette, its typeface Söhne at weight 300, its spacing scale and the token for its brand colour">
            <div className="art-card art-palette">
              <div className="art-card-head"><span>Palette</span><span>stripe.com</span></div>
              <div className="art-swatches">
                {STRIPE.palette.map(([hex, role]) => (
                  <div key={hex} className="art-swatch"><span style={{ background: hex }} /><code>{hex}</code><small>{role}</small></div>
                ))}
              </div>
              <svg className="art-cursor" viewBox="0 0 24 24" aria-hidden><path d="M5 3l14 8-6 1.6L10 19z" fill="#1b1d3a" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" /></svg>
            </div>
            <div className="art-card art-type">
              <b>Aa</b>
              <span>Söhne, 300</span>
              <p>Financial infrastructure to grow your revenue.</p>
            </div>
            <div className="art-card art-spacing">
              <div className="art-card-head"><span>Spacing</span><span>px</span></div>
              <div className="art-ruler">
                {STRIPE.spacing.map((px) => (
                  <div key={px}><i style={{ height: px * 0.9 }} /><code>{px}</code></div>
                ))}
              </div>
            </div>
            <div className="art-card art-token">
              <code>color.action.primary</code>
              <span><i style={{ background: '#533afd' }} />#533afd</span>
            </div>
            <Sparkle className="art-star" />
          </div>
        </div>

        <div className="logo-strip">
          <p className="logo-strip-label">Reads the design systems of</p>
          <BrandMarks />
        </div>
      </div>
    </section>
  );
}

function Showcase() {
  return (
    <section className="showcase" id="demo">
      <Sparkle className="showcase-star" />
      <div className="wrap">
        <header className="showcase-head">
          <h2 className="h2">Your whole design system<br /><strong>in one run</strong></h2>
          <p className="showcase-sub"><span className="mark-bar">Paste a URL and watch a real browser read it, live.</span></p>
        </header>
        <div className="showcase-frame">
          <span className="showcase-chip showcase-chip-1"><i style={{ background: '#533afd' }} />primary #533afd</span>
          <span className="showcase-chip showcase-chip-2">Söhne 300</span>
          <span className="showcase-chip showcase-chip-3">AA 7.4</span>
          <div className="app-window">
            <div className="app-bar">
              <span className="app-bar-brand">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/brand-mark.svg" alt="" width={20} height={20} />
                designlang
              </span>
              <span className="app-bar-tabs" aria-hidden>
                <span className="is-on">Read</span><span>Motion</span><span>Studio</span>
              </span>
              <span className="app-bar-plan">{PLAN.name}, {PLAN.price}/{PLAN.period}</span>
            </div>
            <div className="app-body">
              <Theatre autoStart="stripe.com" redirectOnSubmit />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const FEATURES_GRID = [
  { tone: 'tone-purple', Art: TokensIllustration, title: 'W3C design tokens, linked', body: 'Primitive, semantic and composite layers, ready for Tailwind, CSS variables, Figma variables and shadcn.' },
  { tone: 'tone-lime', Art: PlatformsIllustration, title: 'One run, eleven outputs', body: 'SwiftUI, Jetpack Compose, Flutter, a WordPress block theme and every web format. No second tool.' },
  { tone: 'tone-white', Art: EditorIllustration, title: 'Lives inside your editor', body: 'An MCP server for Claude Code, Cursor and Windsurf, plus AGENTS.md and .cursorrules written for you.' },
  { tone: 'tone-grey', Art: ReadIllustration, title: 'Reads the live page', body: 'A real browser renders the site, so you get what shipped: computed colours, fonts and spacing, not guesses.' },
  { tone: 'tone-white', Art: ContrastIllustration, title: 'Contrast, fixed for you', body: 'A WCAG audit of every colour pair, with the smallest hue shift that passes AA.' },
  { tone: 'tone-navy', Art: DriftIllustration, title: 'A CI check for drift', body: 'Snapshot your tokens and fail the build when the live design system quietly changes.' },
];

function FeaturesSection() {
  return (
    <section className="section">
      <div className="wrap">
        <header className="section-head">
          <h2 className="h2">Everything you&rsquo;d build <strong>by hand</strong></h2>
          <p className="lede"><span className="mark-bar mark-bar-purple">Nine extractors, eleven output formats, one design system.</span></p>
        </header>

        <div className="stat-row">
          <div className="stat-tile tone-purple" data-reveal style={{ '--i': 0 }}><span className="stat-num" data-count="11">11</span><span className="stat-label">output formats, from Tailwind to SwiftUI</span></div>
          <div className="stat-tile tone-lime" data-reveal style={{ '--i': 1 }}><span className="stat-num" data-count="26">26</span><span className="stat-label">capabilities in one command</span></div>
          <div className="stat-tile tone-grey" data-reveal style={{ '--i': 2 }}><span className="stat-num">MIT</span><span className="stat-label">licensed. The CLI is free, for good.</span></div>
        </div>

        <div className="feature-grid">
          {FEATURES_GRID.map(({ tone, Art, title, body }, i) => (
            <article key={title} className={`feature-card ${tone}`} data-reveal style={{ '--i': i % 3 }}>
              <Art className="feature-art" />
              <h3>{title}</h3>
              <p>{body}</p>
            </article>
          ))}
        </div>

        <div className="section-actions">
          <a href="/features" className="btn-pill">See all 26 capabilities<span className="btn-pill-arrow"><Arrow /></span></a>
          <a href="/blog/mcp-launch" className="btn">Set up the MCP server</a>
        </div>
      </div>
    </section>
  );
}

function RedditSection() {
  return (
    <section className="section rdt-section">
      <div className="wrap" style={{ textAlign: 'center', marginBottom: 36 }}>
        <h2 className="h2">What developers said <strong>at launch</strong></h2>
        <p className="lede" style={{ margin: '0 auto' }}>
          Unedited comments from the r/ClaudeAI launch thread.
        </p>
      </div>
      <RedditMarquee />
    </section>
  );
}

function GallerySection() {
  return (
    <section className="section">
      <div className="wrap">
        <h2 className="h2">Real reads, <strong>on this site</strong></h2>
        <p className="lede" style={{ marginBottom: 36 }}>
          Eight brands. Eight real <code className="kbd">npx designlang &lt;host&gt;</code> runs. Click any card to open the actual brand book.
        </p>
        <div className="gallery-grid">
          {GALLERY.map(g => (
            <a
              key={g.host}
              href={`/gallery/${g.slug}`}
              className="gal-card gal-real"
            >
              <div
                className="gal-swatch"
                style={{ background: g.primary }}
              />
              <div className="gal-logo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`https://icon.horse/icon/${g.host}`}
                  alt=""
                  loading="lazy"
                  width={64}
                  height={64}
                />
              </div>
              <div className="gal-meta">
                <span className="gal-host">{g.host}</span>
                <span className="gal-grade">Brand book</span>
              </div>
            </a>
          ))}
        </div>
        <div style={{ marginTop: 28, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <a href="/gallery" className="btn">Browse the gallery</a>
        </div>
      </div>
    </section>
  );
}

function FaqSection() {
  return (
    <section id="faq" className="section">
      <div className="wrap-narrow">
        <h2 className="h2">Good <span className="script">questions</span></h2>
        <p className="lede" style={{ marginBottom: 36 }}>
          Quick answers about installing designlang, the output formats, the MCP server, and how it compares to Style Dictionary, Subframe, v0 and design-extractor.com.
        </p>
        <div className="faq-list">
          {FAQ.map((item, i) => (
            <details key={i} className="faq-item" open={i === 0}>
              <summary className="faq-q">{item.q}</summary>
              <div className="faq-a">{item.a}</div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function SeoCopySection() {
  return (
    <section id="about" className="section seo-copy-section">
      <div className="wrap-narrow seo-copy">
        <h2 className="h2">An open-source CLI that turns any URL into a complete design system.</h2>
        <div className="seo-prose">
          <p>
            <strong>designlang</strong> is a free, MIT-licensed command-line tool that points a headless Chromium browser at any
            live website and reads its design system off the rendered DOM. One run emits W3C{' '}
            <strong>DTCG tokens</strong> in primitive, semantic and composite layers, plus a Tailwind config, CSS variables,
            Figma Variables JSON, a shadcn/ui theme, React / Vue / Svelte theme objects, iOS SwiftUI extensions,
            Android Jetpack Compose <code>Theme.kt</code>, Flutter <code>ThemeData</code>, a WordPress block theme, and a
            print-ready brand-book PDF with chapter bookmarks and the tokens embedded as a file attachment.
          </p>
          <p>
            designlang is built for the AI-coding era. The bundled <strong>stdio MCP server</strong> exposes every extracted
            artefact — colours, typography, spacing, motion, anatomy, accessibility findings — to Claude Code, Cursor and
            Windsurf as native MCP resources. The CLI also writes <code>AGENTS.md</code>, <code>.cursorrules</code> and
            Claude Code skills directly into your repo so any agent can read the system without prompting.
          </p>
          <p>
            Beyond extraction, designlang ships a <strong>CSS health audit</strong> (specificity graph, dead-rule detection,
            duplicate declaration count, <code>@keyframes</code> catalogue), a <strong>WCAG remediation</strong> step that
            picks the smallest hue-shift to pass AA, a <strong>semantic region classifier</strong> for navs / hero / pricing
            / testimonials / footer, <strong>component clustering</strong> with variant and slot detection, dark-mode pairing,
            authenticated crawling, and a <strong>CI drift bot</strong> that fails the build when the system silently changes.
          </p>
          <p>
            Designed as a strict superset of <a href="/vs/design-extractor">design-extractor.com</a>, designlang ships the
            entire DESIGN.md spec (see <a href="/spec">the spec page</a>) plus everything you actually need to build the design.
            The CLI is free and open source, with no signup or API key. Try it on <a href="#extract">any URL above</a> or run{' '}
            <code className="kbd" style={{ fontSize: 12 }}>npx designlang stripe.com</code> in your terminal.
          </p>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <main>
      <Hero />
      <Showcase />
      <FeaturesSection />
      <RedditSection />
      <GallerySection />
      <SeoCopySection />
      <FaqSection />
    </main>
  );
}
