import Theatre from './components/theatre/Theatre';
import RedditMarquee from './components/RedditMarquee';
import CopyCmd from './components/CopyCmd';
import BrandMarks from './components/BrandMarks';
import { FAQ } from './seo-config';
import JsonLd from './components/marketing/JsonLd';
import { homeLd } from '../lib/marketing/schema.js';
import './home.css';
import Art from './components/Art';

function Arrow() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 14 14 4M6 4h8v8" />
    </svg>
  );
}

function Hero() {
  return (
    <section className="hero">
      <div className="wrap">
        <div className="hero-grid">
          <div className="hero-art">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/art/hero-designer.webp"
              srcSet="/art/hero-designer-820.webp 820w, /art/hero-designer.webp 1536w"
              sizes="(max-width: 1480px) 100vw, 1480px"
              width={1536}
              height={1024}
              alt="Oil painting of a designer in headphones at a desk, a monitor of colour swatches and type in front of her"
              fetchPriority="high"
            />
          </div>

          <div className="hero-copy">
            <h1 className="h1">
              Every AI can design.
              <br />
              <strong>designlang knows if it&rsquo;s any good.</strong>
            </h1>
            <div className="hero-side">
            <p className="lede">
              A real browser reads the page and measures it: how generic it looks, and how close it stays to your
              brand. Try it on any site.
            </p>
            <form className="hero-slop" action="/slop" method="get">
              <label htmlFor="hero-slop-url" className="sr-only">Page to score</label>
              <input id="hero-slop-url" name="url" type="text" inputMode="url" autoComplete="off" placeholder="Paste any URL, like linear.app" required />
              <button type="submit">Get its Slop Score</button>
            </form>
            <p className="hero-note">Free, no account. Or read a whole design system: <a href="#demo">see it run</a>, or <code>npx designlang stripe.com</code></p>
            </div>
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
    <section className="showcase" id="demo" aria-labelledby="sc-title">
      <div className="wrap">
        <header className="sc-head">
          <h2 id="sc-title" className="dp-h2">Your whole design system in one run</h2>
          <p>Paste a URL and watch a real browser read it, live: colours, type, spacing and components, then the files to take with you.</p>
        </header>
      </div>
      <div className="sc-stage">
      <Art name="showcase" className="sc-art" sizes="100vw" />
      <div className="wrap">
        <div className="showcase-frame">
          <div className="app-window">
            <div className="app-bar">
              <span className="app-bar-brand dl-lockup">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/brand-mark.svg" alt="" width={14} height={14} />
                <span>designlang</span>
              </span>
              <span className="app-bar-tabs" aria-hidden>
                <span className="is-on">Read</span><span>Motion</span><span>Studio</span>
              </span>
            </div>
            <div className="app-body">
              <Theatre reel="/demo/stripe-reel.ndjson" redirectOnSubmit />
            </div>
          </div>
        </div>
      </div>
      </div>
    </section>
  );
}





// From bench/results/2026-11-03-after.md and 2026-09-15-baseline.md.
function ProofSection() {
  return (
    <section className="section" aria-labelledby="pf-title">
      <div className="wrap">
        <header className="pf-head">
          <h2 id="pf-title" className="dp-h2">A better read, measured</h2>
          <p>
            A token file is only as good as the read underneath it. We score it against hand-checked ground truth for
            each site, and run a rival extractor on the same sites with default settings.
          </p>
        </header>
        <Art name="proof" className="pf-art" sizes="(max-width: 1480px) 100vw, 1480px" />
        <div className="pf-grid">
          <div className="pf-tile pf-tile-main">
            <span className="pf-num">7 of 8</span>
            <span className="pf-label">sites where designlang named the right brand colour, within ΔE 10. Dembrandt named 4 of 8.</span>
          </div>
          <div className="pf-tile">
            <span className="pf-num">10.3s</span>
            <span className="pf-label">median time for a full read. Dembrandt took 29.4s on the same machine.</span>
          </div>
          <div className="pf-tile">
            <span className="pf-num">8 of 8</span>
            <span className="pf-label">body fonts named correctly. Both tools got all eight.</span>
          </div>
        </div>
        <p className="pf-source">
          designlang 13.3.2 against Dembrandt 0.39.2 on 3 November 2026, 8 sites: stripe.com, linear.app, gov.uk,
          duolingo.com, hubspot.com, paypal.com, supabase.com and framer.com. paypal.com is the one we still miss. On an
          earlier 27-site run in September designlang was behind on colour, 9 of 17 against 12 of 17; the{' '}
          <a href="https://github.com/Manavarya09/design-extract/blob/main/docs/plans/2026-11-03-dembrandt-parity.md">parity notes</a>{' '}
          say what changed. Reproduce it with <code>node bench/run.mjs</code>, or read the <a href="/compare/dembrandt">full comparison</a>.
        </p>
      </div>
      <div className="pf-voices">
        <div className="wrap"><h3 className="pf-voices-h">What developers said when the CLI launched on r/ClaudeAI</h3></div>
        <RedditMarquee />
      </div>
    </section>
  );
}


const FREE_TOOLS = [
  { href: '/slop', art: 'slop', title: 'Slop Score', body: 'How generic does a page look? Ten measured tells of AI-made design, each with its evidence.' },
  { href: '/leaderboard', art: 'leaderboard', title: 'AI Design Leaderboard', body: 'Which model designs on brand? Every model builds the same screens; we measure them all.' },
  { href: '/design-index', art: 'index', title: 'The Design Index', body: 'The measured design systems of over a thousand sites. Compare any two.' },
  { href: '/bench', art: 'bench', title: 'DesignBench', body: 'How accurate is extraction? Hand-sourced truth, every result published, misses first.' },
];

function FreeTools() {
  return (
    <section className="section" aria-labelledby="ft-title">
      <div className="wrap">
        <div className="ft-head">
          <h2 id="ft-title" className="dp-h2">Four free tools, all measured</h2>
          <p>No account, no model deciding the score. A real browser reads every page.</p>
        </div>
        <ul className="ft-grid">
          {FREE_TOOLS.map((t) => (
            <li key={t.href}>
              <a href={t.href} className="ft-card">
                <Art name={t.art} className="ft-art" sizes="(max-width: 900px) 100vw, 25vw" />
                <span className="ft-title">{t.title}</span>
                <span className="ft-body">{t.body}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function VerifySection() {
  return (
    <section className="section" aria-labelledby="vf-title">
      <div className="wrap">
        <div className="cli is-flip">
          <Art name="verify" className="cli-art" sizes="(max-width: 1040px) 100vw, 56vw" />
          <div className="cli-copy">
            <h2 id="vf-title" className="dp-h2">Verify &amp; Fix, in your editor</h2>
            <p>
              Claude Code or Cursor builds a screen. designlang renders it at phone, tablet and desktop widths and in dark
              mode, checks it against your confirmed brand, and hands back exactly what drifted. The editor fixes it and
              checks again until it passes.
            </p>
            <pre className="vf-demo" aria-label="Example verify_ui result">{`verify_ui  localhost:3000/pricing

FAIL  On brand 71/100   Generic look 38/100
●  primary colour  390/1280px  expected #2f5d3a, found #6366f1
●  button          1280px      expected 10px, found 6px
●  Coloured glow shadows (generic AI tell)

fix: Replace #6366f1 with #2f5d3a (var(--color-primary)).`}</pre>
            <div className="hero-cta">
              <a href="/pricing" className="btn-pill">See plans<span className="btn-pill-arrow"><Arrow /></span></a>
              <CopyCmd cmd="npx designlang verify-ui localhost:3000 --brand DESIGN.md" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function CliSection() {
  return (
    <section className="section" aria-labelledby="cli-title">
      <div className="wrap">
        <div className="cli">
          <Art name="cli" className="cli-art" sizes="(max-width: 1040px) 100vw, 56vw" />
          <div className="cli-copy">
            <h2 id="cli-title" className="dp-h2">The CLI stays free</h2>
            <p>
              designlang is an open-source command-line tool. It runs on your machine with no account and no key,
              and it will stay MIT licensed.
            </p>
            <CopyCmd cmd="npx designlang stripe.com" />
          <ul className="cli-list">
            <li><b>Every output format</b><span>DTCG tokens, Tailwind, CSS variables, Figma variables, shadcn, SwiftUI, Compose, Flutter and WordPress.</span></li>
            <li><b>A local MCP server</b><span><code>npx designlang mcp</code> gives Claude Code, Cursor and Windsurf the tokens from your last read.</span></li>
            <li><b>A drift check for CI</b><span><code>npx designlang ci</code> fails a build when the live design system changes.</span></li>
            <li><b>Brand Check</b><span><code>npx designlang check</code> lints your code against the tokens.</span></li>
          </ul>
          </div>
        </div>
      </div>
    </section>
  );
}


function FaqSection() {
  return (
    <section id="faq" className="section">
      <div className="wrap faq-split">
        <Art name="faq" className="is-square faq-art" sizes="(max-width: 900px) 100vw, 36vw" />
        <div>
        <h2 className="dp-h2">Questions</h2>
        <div className="faq-list">
          {FAQ.map((item, i) => (
            <details key={i} className="faq-item" open={i === 0}>
              <summary className="faq-q">{item.q}</summary>
              <div className="faq-a">{item.a}</div>
            </details>
          ))}
        </div>
        </div>
      </div>
    </section>
  );
}

function SeoCopySection() {
  return (
    <section id="about" className="section seo-copy-section">
      <div className="wrap story">
      <div className="seo-copy">
        <h2 className="dp-h2">About designlang</h2>
        <div className="seo-prose">
          <p>
            <strong>designlang</strong> reads the design system of any live website with a real browser: colours, type,
            spacing, radii, shadows, motion and components, taken from the rendered page rather than guessed from
            class names. The free, MIT-licensed CLI emits W3C <strong>DTCG tokens</strong>, a Tailwind config, CSS
            variables, Figma variables, a shadcn/ui theme and native themes for SwiftUI, Jetpack Compose and Flutter,
            and runs a stdio <strong>MCP server</strong> for Claude Code, Cursor and Windsurf.
          </p>
        </div>
      </div>
        <Art name="ai" className="story-art" sizes="(max-width: 900px) 100vw, 56vw" />
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <main className="home">
      <JsonLd data={homeLd(FAQ)} />
      <Hero />
      <FreeTools />
      <VerifySection />
      <Showcase />
      <ProofSection />
      <CliSection />
      <FaqSection />
      <SeoCopySection />
    </main>
  );
}
