import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { notFound } from 'next/navigation';
import { launchData } from '../../../lib/launch-data.js';
import '../../marketing.css';
import '../../launch.css';

export const dynamicParams = false;

export function generateStaticParams() {
  return (launchData('index-list') || []).filter((e) => /^[a-z0-9.-]+$/.test(e.domain)).map((e) => ({ domain: e.domain }));
}

function entry(domain) {
  try { return JSON.parse(readFileSync(join(process.cwd(), 'public', 'index-data', `${domain}.json`), 'utf8')); } catch { return null; }
}

export async function generateMetadata({ params }) {
  const { domain } = await params;
  const e = entry(domain);
  if (!e) return { title: 'Not in the Design Index — designlang' };
  return {
    title: `${domain} design system: colours, fonts and spacing — designlang`,
    description: `The measured design system of ${domain}: primary ${e.colors.primary || 'not found'}, ${e.fonts.join(', ') || 'system fonts'}, a ${e.spacingBase || '—'}px spacing base. Read in a real browser on ${e.readAt}.`,
    alternates: { canonical: `https://designlang.app/design-index/${domain}` },
  };
}

const HEX = /^#[0-9a-f]{6}$/i;
const BAND = { distinct: 'Looks distinct', mixed: 'Some generic tells', generic: 'Looks generic' };

export default async function IndexEntry({ params }) {
  const { domain } = await params;
  const e = entry(domain);
  if (!e) notFound();
  const roles = ['primary', 'secondary', 'accent'].filter((k) => HEX.test(e.colors[k] || ''));
  const max = Math.max(...e.typeScale, 1);
  return (
    <main>
      <section className="pg-hero">
        <div className="wrap">
          <p className="ix-optout"><a href="/design-index">Design Index</a></p>
          <h1 className="h1" style={{ overflowWrap: 'anywhere' }}>{domain}</h1>
          <p className="lede">Measured in a real browser on {new Date(e.readAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}. For reference and benchmarking.</p>
          <div className="pg-hero-cta">
            <span className={`band is-${e.slop.band}`}>{BAND[e.slop.band]} · Slop Score {e.slop.score}</span>
            <a className="btn-pill" href={`/design-index/compare?a=${domain}`}>Compare with another site</a>
          </div>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 40 }}>
        <div className="wrap ix-entry">
          <div className="ix-card is-wide">
            <h2>Colours</h2>
            <div className="ix-palette">
              {roles.map((k) => <div key={k} className="ix-sw"><i style={{ background: e.colors[k] }} /><span><b>{k}</b>{e.colors[k]}</span></div>)}
              {e.colors.neutrals.filter((h) => HEX.test(h)).map((h) => <div key={h} className="ix-sw"><i style={{ background: h }} /><span><b>neutral</b>{h}</span></div>)}
            </div>
          </div>
          <div className="ix-card">
            <h2>Fonts</h2>
            {e.fonts.length ? <ul className="ix-fonts">{e.fonts.map((f) => <li key={f}>{f}</li>)}</ul> : <p>No web fonts; the system font renders the text.</p>}
          </div>
          <div className="ix-card">
            <h2>Type scale</h2>
            <div className="ix-scale">{e.typeScale.map((px) => <div key={px}><span>{px}px</span><i style={{ width: `${Math.max(4, (px / max) * 100)}%` }} /></div>)}</div>
          </div>
          <div className="ix-card">
            <h2>Corners</h2>
            {e.radii.length ? <div className="ix-radii">{e.radii.map((r) => <div key={r}><i style={{ borderRadius: Math.min(r, 24) }} />{r >= 999 ? 'pill' : `${r}px`}</div>)}</div> : <p>Square corners throughout.</p>}
          </div>
          <div className="ix-card">
            <h2>Spacing and depth</h2>
            <p>Spacing base: <b>{e.spacingBase ? `${e.spacingBase}px` : 'none found'}</b></p>
            <p>Distinct shadows: <b>{e.shadows}</b></p>
            <p>Text and background pairs below WCAG AA: <b>{e.a11y.failingPairs}</b></p>
          </div>
          <div className="ix-card is-wide">
            <p className="ix-optout">Is this your site? To remove it, write to <span>takedown@designlang.app</span>; it leaves the index, the sitemap and the compare tool on the next build. Measure your own site any time: <code>npx designlang {domain}</code></p>
          </div>
        </div>
      </section>
    </main>
  );
}
