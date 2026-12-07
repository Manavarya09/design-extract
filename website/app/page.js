import Theatre from './components/theatre/Theatre';
import RedditMarquee from './components/RedditMarquee';
import CopyCmd from './components/CopyCmd';
import BrandMarks from './components/BrandMarks';
import SponsorFlow from './components/SponsorFlow';
import { FAQ } from './seo-config';
import JsonLd from './components/marketing/JsonLd';
import { homeLd } from '../lib/marketing/schema.js';
import './home.css';
import Art from './components/Art';
import { launchData } from '../lib/launch-data.js';
import { DETECTORS } from '../../src/slop/detectors.js';
import { ALL_ITEMS } from '../lib/library/catalog.js';
import { SOUND_ITEMS, SOUND_FEATURED, soundBundle } from '../lib/library/sounds.js';
import { posterOf } from '../lib/library/view.js';
import { SoundPad } from './library/sound/Sound';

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
              Read any site&rsquo;s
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
            <p className="hero-note">Free with a Google account, with a daily limit. The CLI is free and open source.</p>
            </div>
          </div>

        </div>

        <div className="logo-strip">
          <p className="logo-strip-label">Reads the design systems of</p>
          <BrandMarks />
        </div>

        <SponsorFlow />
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





// Our own measurements: the newest DesignBench run (data/launch/bench.json,
// the same file /bench renders), so the two pages always agree. The numbers
// in the fallback are the 4 November 2026 run.
function benchFacts() {
  const b = launchData('bench');
  const s = b?.summary?.designlang;
  if (!s) return { sites: 111, fontSites: 101, fontHits: 89, colorSites: 53, colorHits: 32, median: 7.9, date: '4 November 2026' };
  const date = b.date ? new Date(`${b.date}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : null;
  return { sites: s.sites, fontSites: s.fontSites, fontHits: s.fontHits, colorSites: s.colorSites, colorHits: s.colorHits, median: s.medianSeconds, date };
}

function ProofSection() {
  const f = benchFacts();
  const fontPct = f.fontSites ? Math.round((f.fontHits / f.fontSites) * 100) : null;
  return (
    <section className="section" aria-labelledby="pf-title">
      <div className="wrap">
        <header className="pf-head">
          <h2 id="pf-title" className="dp-h2">What one read gives you</h2>
          <p>
            A real browser opens the page, lets it render, and measures what it painted: colours, type, spacing, radii,
            shadows, motion and components. You get the system back as files your tools already read.
          </p>
        </header>
        <Art name="proof" className="pf-art" sizes="(max-width: 1480px) 100vw, 1480px" />
        <div className="pf-grid">
          <div className="pf-tile pf-tile-main">
            <span className="pf-num">{f.median}s</span>
            <span className="pf-label">for a full read of a live site, median, from opening the page to the finished token files.</span>
          </div>
          <div className="pf-tile">
            <span className="pf-num">1 read</span>
            <span className="pf-label">writes DTCG tokens, Tailwind, CSS variables, Figma variables, shadcn, SwiftUI, Compose, Flutter, WordPress, a brand-book PDF and rules for your AI editor.</span>
          </div>
          <div className="pf-tile">
            <span className="pf-num">{fontPct}%</span>
            <span className="pf-label">of body fonts named correctly ({f.fontHits} of {f.fontSites}) across the {f.sites} hand-checked sites on DesignBench.</span>
          </div>
        </div>
        <p className="pf-source">
          Measured{f.date ? ` on ${f.date}` : ''} against hand-checked truth for each site. Brand colour is the harder read, right on
          {' '}{f.colorHits} of {f.colorSites} sites today, and it is what we are improving next. Every site, its source and every miss is on{' '}
          <a href="/bench">DesignBench</a>; reproduce it with <code>node bench/run.mjs</code>.
        </p>
      </div>
      <div className="pf-voices">
        <div className="wrap"><h3 className="pf-voices-h">What developers said when the CLI launched on r/ClaudeAI</h3></div>
        <RedditMarquee />
      </div>
    </section>
  );
}


// The component library, the main thing designlang offers now. A bento of its
// five kinds, each shown by its own card pictures (the sounds by a live pad),
// each a crawlable link to that kind's list, and one install command.
const LIB_PICS = {
  ui: ['ai-thread', 'data-table', 'prompt-input'],
  fx: ['ink-bloom'],
  motion: ['motion-toast-stack'],
  app: ['mobile-now-playing', 'mobile-boarding-pass', 'mobile-fitness-today'],
};

function LibPic({ slug, className = '' }) {
  const p = posterOf(slug);
  if (!p) return null;
  return <img className={className} src={`/library-poster/${slug}.webp?v=${p.v}`} width={p.w} height={p.h} alt="" loading="lazy" decoding="async" />;
}

function LibraryTile({ href, count, kind, title, body, className, children }) {
  return (
    <li className={`lx-tile ${className}`}>
      <div className="lx-art" aria-hidden="true">{children}</div>
      <a className="lx-copy" href={href}>
        <span className="lx-kind">{kind}</span>
        <span className="lx-count">{count}</span>
        <span className="lx-title">{title}<svg className="lx-arrow" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
        <span className="lx-body">{body}</span>
      </a>
    </li>
  );
}

function LibrarySection() {
  const n = (k) => ALL_ITEMS.filter((s) => k.includes(s.kind)).length;
  const clackSrc = SOUND_ITEMS.find((s) => s.id === SOUND_FEATURED);
  const clack = clackSrc && {
    id: clackSrc.id, name: clackSrc.name, group: clackSrc.group, made: clackSrc.made, length: clackSrc.length,
    defaults: Object.fromEntries(clackSrc.controls.map((c) => [c.prop, c.default])), bundle: soundBundle(),
  };
  return (
    <section className="section" id="library" aria-labelledby="lib-title">
      <div className="wrap">
        <header className="pf-head">
          <h2 id="lib-title" className="dp-h2">A free component library</h2>
          <p>
            Every item is free and open source, has a live preview and its source, and installs into your project with
            one shadcn command. Fit any of them to your own brand&rsquo;s colours and type.
          </p>
        </header>
        <ul className="lx-grid">
          <LibraryTile className="lx-ui" href="/library/all#ui" kind="Components" count={n(['ui', 'section'])} title="Components and sections"
            body="React and Tailwind CSS, written to the shadcn/ui conventions: forms, overlays, data, AI chat and whole website sections.">
            <div className="lx-fan">{LIB_PICS.ui.map((s) => <LibPic key={s} slug={s} />)}</div>
          </LibraryTile>
          <LibraryTile className="lx-fx lx-bleed" href="/library/all#fx" kind="Effects" count={n(['fx'])} title="Animated effects"
            body="Shader backgrounds, moving text, pointer and scroll interactions, with settings you change live.">
            <LibPic slug={LIB_PICS.fx[0]} />
          </LibraryTile>
          <LibraryTile className="lx-motion lx-bleed" href="/library/all#motion" kind="Motion" count={n(['motion'])} title="Interface motions"
            body="How dialogs, sheets, lists and controls move, with the spring or curve, copied as CSS or for Motion.">
            <LibPic slug={LIB_PICS.motion[0]} />
          </LibraryTile>
          {clack ? (
            <li className="lx-tile lx-sound">
              <div className="lx-art"><SoundPad item={clack} /></div>
              <a className="lx-copy" href="/library/all#sound">
                <span className="lx-kind">Sounds</span>
                <span className="lx-count">{SOUND_ITEMS.length}</span>
                <span className="lx-title">Interface sounds<svg className="lx-arrow" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
                <span className="lx-body">Taps, toggles and feedback, made live with the Web Audio API. No audio files.</span>
              </a>
            </li>
          ) : null}
          <LibraryTile className="lx-app" href="/library/all#app" kind="Mobile" count={n(['app'])} title="Mobile screens"
            body="React Native screens styled with NativeWind, for iOS and Android.">
            <div className="lx-phones">{LIB_PICS.app.map((s) => <LibPic key={s} slug={s} />)}</div>
          </LibraryTile>
        </ul>
        <div className="lx-cta">
          <a href="/library" className="lx-open">Open the library<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></a>
          <CopyCmd cmd="npx shadcn@latest add https://designlang.app/r/button.json" />
        </div>
      </div>
    </section>
  );
}

function SlopSection() {
  return (
    <section className="section" id="slop" aria-labelledby="sl-title">
      <div className="wrap">
        <div className="cli">
          <Art name="slop" className="cli-art" sizes="(max-width: 1040px) 100vw, 56vw" />
          <div className="cli-copy">
            <h2 id="sl-title" className="dp-h2">Every AI can design. designlang knows if it&rsquo;s any good.</h2>
            <p>
              The Slop Score reads any page in a real browser and checks it for {DETECTORS.length} measured tells of AI-made
              design. The same page always gets the same number. A few of the classic ones:
            </p>
            <form className="hero-slop" action="/slop" method="get">
              <label htmlFor="home-slop-url" className="sr-only">Page to score</label>
              <input id="home-slop-url" name="url" type="text" inputMode="url" autoComplete="off" placeholder="Paste any URL, like linear.app" required />
              <button type="submit">Get its Slop Score</button>
            </form>
            <ol className="sl-tells" aria-label="Classic tells">
              {DETECTORS.filter((d) => !d.pageLevel).map((d) => <li key={d.id}>{d.label}</li>)}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}

const FREE_TOOLS = [
  { href: '/slop', art: 'slop', title: 'Slop Score', body: 'How generic does a page look? A score out of 100, measured in a real browser.' },
  { href: '/leaderboard', art: 'leaderboard', title: 'AI Design Leaderboard', body: 'Which model designs on brand? Every model builds the same screens, and we measure them all.' },
  { href: '/design-index', art: 'index', title: 'The Design Index', body: 'The measured design systems of over a thousand sites. Compare any two.' },
  { href: '/bench', art: 'bench', title: 'DesignBench', body: 'How accurate is extraction? Hand-checked truth, every result published, misses first.' },
];

function FreeTools() {
  return (
    <section className="section" aria-labelledby="ft-title">
      <div className="wrap">
        <header className="pf-head">
          <h2 id="ft-title" className="dp-h2">Free, and measured</h2>
          <p>No account and no model deciding the result. A real browser reads every page, and every number links to how it was measured.</p>
        </header>
        <ul className="ft-wall">
          {FREE_TOOLS.map((t) => (
            <li key={t.href}>
              <a href={t.href} className="ft-piece">
                <Art name={t.art} className="ft-paint" sizes="(max-width: 900px) 100vw, 60vw" />
                <span className="ft-placard">
                  <span className="ft-title">{t.title}</span>
                  <span className="ft-body">{t.body}</span>
                  <span className="ft-chip" aria-hidden />
                </span>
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
            <figure className="vf-report" aria-label="Example verify_ui result">
              <div className="vf-head">
                <code>verify_ui localhost:3000/signup</code>
                <span className="vf-badge">Fail</span>
              </div>
              <div className="vf-scores">
                <span><b>71</b>/100 on brand</span>
                <span><b>38</b>/100 generic look</span>
              </div>
              <ul className="vf-issues">
                <li>
                  <span className="vf-what">Primary colour</span>
                  <span className="vf-diff">
                    <i style={{ background: '#2f5d3a' }} aria-hidden />expected <code>#2f5d3a</code>
                    <i style={{ background: '#6366f1' }} aria-hidden />found <code>#6366f1</code>
                  </span>
                </li>
                <li>
                  <span className="vf-what">Button radius</span>
                  <span className="vf-diff">expected <code>10px</code>, found <code>6px</code></span>
                </li>
                <li>
                  <span className="vf-what">Coloured glow shadows</span>
                  <span className="vf-diff">a generic AI tell</span>
                </li>
              </ul>
              <figcaption className="vf-fix"><b>Fix</b> Replace <code>#6366f1</code> with <code>var(--color-primary)</code></figcaption>
            </figure>
            <div className="hero-cta">
              <a href="/docs/verify" className="btn-pill">Set it up<span className="btn-pill-arrow"><Arrow /></span></a>
              <CopyCmd cmd="npx designlang verify-ui localhost:3000 --brand DESIGN.md" />
            </div>
            <p className="hero-note">Works in Claude Code and Cursor. Free.</p>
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
            <strong>designlang</strong> is a free, open-source <a href="/library">component library</a>: animated
            effects, interface motions, React and Tailwind components and website sections, React Native screens and
            interface sounds, each installed with one <code>npx shadcn add</code> command. See <a href="/library/all">every
            item, A to Z</a>.
          </p>
          <p>
            The designlang CLI reads the design system of any live website with a real browser: colours, type,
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
      <LibrarySection />
      <Showcase />
      <SlopSection />
      <VerifySection />
      <FreeTools />
      <ProofSection />
      <CliSection />
      <FaqSection />
      <SeoCopySection />
    </main>
  );
}
