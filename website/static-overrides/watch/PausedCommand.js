'use client';

import { useEffect, useState } from 'react';
import Art from '../components/Art';

// The static site reads sites in the visitor's terminal: one command for the
// site they asked about (?u=), what it writes, and the gallery page when that
// site has already been read.
const OUTPUTS = [
  ['DTCG tokens', 'W3C design tokens: primitive, semantic and composite.'],
  ['Tailwind and CSS', 'A Tailwind theme (v3 and v4) and CSS variables.'],
  ['shadcn/ui theme', 'Drop-in variables for your components.'],
  ['Figma variables', 'Import the palette, type and spacing into Figma.'],
  ['Rules for your AI', 'AGENTS.md and Cursor rules, so Claude and Cursor use the real tokens.'],
  ['Native themes', 'SwiftUI, Jetpack Compose and Flutter, from the same read.'],
];

export default function RunLocally({ read = {} }) {
  const [host, setHost] = useState('stripe.com');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const u = new URLSearchParams(window.location.search).get('u') || '';
    const h = u.trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/^www\./, '').toLowerCase();
    if (/^[a-z0-9.-]+\.[a-z]{2,}$/.test(h)) setHost(h);
  }, []);

  const cmd = `npx designlang ${host}`;
  const known = read[host];
  const copy = () => navigator.clipboard?.writeText(cmd).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); }, () => {});

  return (
    <section className="section" style={{ paddingTop: 72, paddingBottom: 72 }}>
      <div className="wrap">
        <div className="pg-hero-grid">
        <div>
        <h1 className="h1" style={{ fontSize: 'clamp(38px, 6vw, 68px)', maxWidth: '18ch' }}>
          Read <strong>{host}</strong> in your terminal
        </h1>
        <p className="lede" style={{ marginTop: 18, maxWidth: '56ch' }}>
          A real browser opens the page on your machine and writes its design system to
           <code className="kbd" style={{ whiteSpace: 'nowrap' }}>./design-extract-output</code> in about ten seconds. Free, open source, no account.
        </p>

        <div style={{ marginTop: 28, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <code className="mono" style={{ padding: '14px 22px', background: 'var(--navy)', color: '#e6e7f2', borderRadius: 999, fontSize: 16, maxWidth: '100%', overflowX: 'auto' }}>
            {cmd}
          </code>
          <button type="button" className="btn btn-sm" onClick={copy}>{copied ? 'Copied' : 'Copy'}</button>
        </div>
        <p style={{ marginTop: 10, fontSize: 14, color: 'var(--fg-3)' }}>Needs Node.js 20 or later.</p>

        {known && (
          <p style={{ marginTop: 28 }}>
            <a className="btn-pill" href={`/design-system/${known.page}`}>
              See {known.name}’s design system, already read
              <span className="btn-pill-arrow" aria-hidden>
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 14 14 4M6 4h8v8" /></svg>
              </span>
            </a>
          </p>
        )}
        </div>
        <Art name="limit" priority />
        </div>

        <h2 className="h2" style={{ marginTop: 56, fontSize: 'clamp(24px, 3vw, 32px)' }}>What you get</h2>
        <dl className="fd-grid" style={{ marginTop: 18 }}>
          {OUTPUTS.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}
        </dl>

        <p style={{ marginTop: 32, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <a className="btn" href="/docs/getting-started">Getting started</a>
          <a className="btn" href="/gallery">Browse the gallery</a>
        </p>
      </div>
    </section>
  );
}
