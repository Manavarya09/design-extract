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
              Read any <span className="nowrap">site&rsquo;s<span className="hero-squiggle-anchor" aria-hidden>
                <svg className="hero-squiggle" viewBox="0 0 120 60" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 48C22 20 40 10 52 22s-6 30 12 26S96 22 110 10" />
                  <path d="M94 8l16 2-4 15" />
                </svg>
              </span></span>
              <br />
              <strong>design system</strong>
            </h1>
            <div className="hero-side">
            <p className="lede">
              Paste a URL and a real browser reads its colours, type and spacing, then hands them
              back as tokens for Tailwind, Figma and your AI editor.
            </p>
            <div className="hero-cta">
              <a href="#demo" className="btn-pill">Read a site<span className="btn-pill-arrow"><Arrow /></span></a>
              <CopyCmd cmd="npx designlang stripe.com" />
            </div>
            <p className="hero-note">Your first read here is free. Sign in for 3 more. The CLI is free and open source.</p>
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
    <section className="showcase" id="demo">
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
              <Theatre autoStart="stripe.com" redirectOnSubmit />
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
      <Showcase />
      <ProofSection />
      <CliSection />
      <FaqSection />
      <SeoCopySection />
    </main>
  );
}
