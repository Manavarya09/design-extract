import Theatre from './components/theatre/Theatre';
import RedditMarquee from './components/RedditMarquee';
import CopyCmd from './components/CopyCmd';
import BrandMarks from './components/BrandMarks';
import HeroMorph from './components/home/HeroMorph';
import { RethemeMock, GuardMock, IntelMock } from './components/home/JobMocks';
import PlayOnView from './components/home/PlayOnView';
import { JobGlyph } from './components/onboarding/JobGlyph';
import { FAQ } from './seo-config';
import { PLAN, PLANS, jobLines } from '../lib/plan.js';
import { JOBS, DEPTH } from '../lib/marketing/jobs.js';
import { getFeature } from '../lib/marketing/features.js';
import JsonLd from './components/marketing/JsonLd';
import { homeLd } from '../lib/marketing/schema.js';
import './home.css';

function Arrow() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 14 14 4M6 4h8v8" />
    </svg>
  );
}

function Hero() {
  return (
    <section className="hx" aria-labelledby="hx-title">
      <div className="wrap">
        <div className="hx-grid">
          <div className="hx-copy">
            <h1 id="hx-title" className="hx-h1">Make your AI build on-brand UI, and keep it that way.</h1>
            <p className="hx-lede">
              Most new interfaces are written by Cursor, Claude and v0, and they ship in the same grey cards and blue
              buttons. designlang reads a live site’s real design system, re-themes your app to it in a pull request,
              checks every later pull request against it, and tells you when a competitor changes theirs.
            </p>
            <div className="hx-cta">
              <a href={JOBS.retheme.href} className="btn-pill">Re-theme my app<span className="btn-pill-arrow"><Arrow /></span></a>
              <a href="#jobs" className="btn">See the three jobs</a>
            </div>
            <p className="hx-note">
              Paid plans start at {PLAN.price} a month. The CLI that does the reading is free and MIT licensed:
              {' '}<code>npx designlang stripe.com</code>
            </p>
          </div>
          <HeroMorph />
        </div>

        <div className="logo-strip">
          <p className="logo-strip-label">Reads the design systems of</p>
          <BrandMarks />
        </div>
      </div>
    </section>
  );
}

function Depth({ job }) {
  return (
    <div className="jb-depth">
      <h3>Behind it</h3>
      <ul>
        {job.features.map((slug) => {
          const f = getFeature(slug);
          return f ? <li key={slug}><a href={`/features/${slug}`}>{f.name}</a></li> : null;
        })}
        {job.tools.map(([name]) => <li key={name}><span>{name}</span></li>)}
      </ul>
    </div>
  );
}

function Job({ job, Mock, flip, outputsLabel }) {
  return (
    <section className={`jb jb-${job.key}${flip ? ' jb-flip' : ''}`} id={job.key} aria-labelledby={`jb-${job.key}`}>
      <div className="jb-copy">
        <span className="jb-name"><JobGlyph job={job.key} />{job.name}</span>
        <h2 id={`jb-${job.key}`} className="jb-h2">{job.title}</h2>
        <p className="jb-pitch">{job.pitch}</p>
        <div className="jb-outputs">
          <h3>{outputsLabel}</h3>
          <ul>{job.outputs.map((o) => <li key={o}>{o}</li>)}</ul>
        </div>
        <div className="jb-actions">
          <a className="btn-pill" href={job.href}>{job.cta}<span className="btn-pill-arrow"><Arrow /></span></a>
        </div>
        <Depth job={job} />
      </div>
      <div className="jb-mock"><Mock /></div>
    </section>
  );
}

function Jobs() {
  return (
    <div className="wrap jb-list" id="jobs">
      <Job job={JOBS.retheme} Mock={RethemeMock} outputsLabel="In the pull request" />
      <Job job={JOBS.guard} Mock={GuardMock} flip outputsLabel="What it covers" />
      <Job job={JOBS.intel} Mock={IntelMock} outputsLabel="What you hear about" />
    </div>
  );
}

function DepthSection() {
  return (
    <section className="section" aria-labelledby="dp-title">
      <div className="wrap">
        <div className="dp">
          <div className="dp-head">
            <h2 id="dp-title" className="dp-h2">Depth inside every report</h2>
            <p>
              The three jobs stand on the same read. These come with it, whichever job you use, so a re-theme, a
              flagged pull request or a competitor alert can always show its working.
            </p>
          </div>
          <dl className="dp-grid">
            {DEPTH.map(([name, body]) => (
              <div key={name}><dt>{name}</dt><dd>{body}</dd></div>
            ))}
          </dl>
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
            Every job is only as good as the read underneath it. We score it against hand-checked ground truth for
            each site, and run a rival extractor on the same sites with default settings.
          </p>
        </header>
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

function WatchSection() {
  return (
    <section className="section" id="demo" aria-labelledby="wt-title">
      <div className="wrap">
        <header className="pf-head">
          <h2 id="wt-title" className="dp-h2">Check the read yourself</h2>
          <p>This is the live reader, running a real browser against stripe.com. Paste any address to try your own.</p>
        </header>
        <div className="wt-frame">
          <Theatre autoStart="stripe.com" redirectOnSubmit />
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
          <div>
            <h2 id="cli-title" className="dp-h2">The CLI stays free</h2>
            <p>
              The reader behind all three jobs is an open-source command-line tool. It runs on your machine with no
              account and no key, and it will stay MIT licensed.
            </p>
            <CopyCmd cmd="npx designlang stripe.com" />
          </div>
          <ul className="cli-list">
            <li><b>Every output format</b><span>DTCG tokens, Tailwind, CSS variables, Figma variables, shadcn, SwiftUI, Compose, Flutter and WordPress.</span></li>
            <li><b>A local MCP server</b><span><code>npx designlang mcp</code> gives Claude Code, Cursor and Windsurf the tokens from your last read.</span></li>
            <li><b>A drift check for CI</b><span><code>npx designlang ci</code> fails a build when the live design system changes.</span></li>
            <li><b>Brand Check</b><span><code>npx designlang check</code> lints your code against the tokens.</span></li>
          </ul>
        </div>
      </div>
    </section>
  );
}

function PricingSection() {
  const paid = ['pro', 'team', 'agency'];
  return (
    <section className="section" aria-labelledby="pr-title">
      <div className="wrap">
        <header className="pf-head">
          <h2 id="pr-title" className="dp-h2">Every plan does all three jobs</h2>
          <p>Plans differ in how much of each job you get and how many people share it. Credits for one-off reads are on top.</p>
        </header>
        <div className="hp-grid">
          {paid.map((key) => {
            const p = PLANS[key];
            return (
              <a key={key} href="/pricing" className={`hp-card hp-${key}`}>
                <span className="hp-name">{p.name}</span>
                <span className="hp-price">{p.price}<small>a month</small></span>
                <ul>{jobLines(key).map((l) => <li key={l.job}>{l.label}</li>)}</ul>
                <span className="hp-extra">{key === 'pro' ? 'Just you' : key === 'team' ? `${p.seats} seats, a shared brand and repos` : `${p.seats} seats and white-label briefs`}</span>
              </a>
            );
          })}
        </div>
        <div className="section-actions">
          <a href="/pricing" className="btn-pill">Compare plans<span className="btn-pill-arrow"><Arrow /></span></a>
          <a href="/features" className="btn">Every feature, by job</a>
        </div>
      </div>
    </section>
  );
}

function FaqSection() {
  return (
    <section id="faq" className="section">
      <div className="wrap-narrow">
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
    </section>
  );
}

function SeoCopySection() {
  return (
    <section id="about" className="section seo-copy-section">
      <div className="wrap-narrow seo-copy">
        <h2 className="dp-h2">About designlang</h2>
        <div className="seo-prose">
          <p>
            <strong>designlang</strong> reads the design system of any live website with a real browser: colours, type,
            spacing, radii, shadows, motion and components, taken from the rendered page rather than guessed from
            class names. The free, MIT-licensed CLI emits W3C <strong>DTCG tokens</strong>, a Tailwind config, CSS
            variables, Figma variables, a shadcn/ui theme and native themes for SwiftUI, Jetpack Compose and Flutter,
            and runs a stdio <strong>MCP server</strong> for Claude Code, Cursor and Windsurf.
          </p>
          <p>
            designlang.app turns that read into three paid jobs. <a href="/retheme">Re-theme</a> opens a pull request
            that puts your app in another site’s design. <a href="/guard">Brand Guard</a> serves your brand rules to AI
            editors over MCP and checks every pull request for off-brand values. <a href="/intel">Competitor intel</a>{' '}
            watches competitors’ key pages and sends a weekly design brief.
          </p>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <main className="home">
      <JsonLd data={homeLd(FAQ)} />
      <Hero />
      <Jobs />
      <DepthSection />
      <ProofSection />
      <WatchSection />
      <CliSection />
      <PricingSection />
      <FaqSection />
      <SeoCopySection />
      <PlayOnView />
    </main>
  );
}
