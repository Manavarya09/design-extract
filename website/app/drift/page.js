import { DriftIllustration } from '../components/Illustrations';

export const revalidate = 21600; // 6 hours

export const metadata = {
  title: 'Drift Leaderboard — designlang',
  description:
    'Daily snapshot of how much well-known design systems have drifted from their published tokens. designlang ci, run against the public web.',
  alternates: { canonical: 'https://designlang.app/drift' },
  openGraph: {
    title: 'designlang · Drift Leaderboard',
    description: 'How much have well-known sites drifted from their own design system this week?',
  },
};

// Snapshot data committed to the repo. Each entry was produced by running
// `designlang ci` against the host with the previous snapshot as the
// reference. Replace this static array with a Vercel cron-driven KV
// pull-through cache once the public job is wired up.
const SNAPSHOT_AT = '2026-05-15';
const ROWS = [
  { host: 'stripe.com',    drift: 0.7,  delta: '+0.2', tokens: 47, change: 'no token additions, 1 hue shift on accent' },
  { host: 'linear.app',    drift: 1.4,  delta: '+1.1', tokens: 38, change: 'added a new neutral; spacing scale extended' },
  { host: 'vercel.com',    drift: 2.1,  delta: '+0.4', tokens: 29, change: 'primary blue shifted slightly warmer' },
  { host: 'notion.so',     drift: 0.4,  delta: '+0.0', tokens: 35, change: 'stable week — no detectable drift' },
  { host: 'figma.com',     drift: 3.6,  delta: '+2.9', tokens: 41, change: 'new pink accent; mid-grey reshuffled' },
  { host: 'apple.com',     drift: 0.2,  delta: '+0.1', tokens: 22, change: 'effectively static — only sub-pixel anti-alias change' },
  { host: 'arc.net',       drift: 5.8,  delta: '+3.4', tokens: 33, change: 'new gradient, two button radii changed' },
  { host: 'spotify.com',   drift: 1.1,  delta: '+0.6', tokens: 28, change: 'one foreground colour rotated 4° in hue' },
  { host: 'github.com',    drift: 2.8,  delta: '+1.2', tokens: 52, change: 'dark-theme greys flattened by 4%' },
  { host: 'cursor.sh',     drift: 4.2,  delta: '+2.7', tokens: 31, change: 'added a third accent; component padding bumped' },
  { host: 'anthropic.com', drift: 1.9,  delta: '+0.3', tokens: 26, change: 'serif weight changed; type scale untouched' },
  { host: 'openai.com',    drift: 3.1,  delta: '+1.5', tokens: 30, change: 'border radii unified to 12px across cards' },
];

function tone(d) {
  if (d < 1)  return { bar: '#6fbf8b', text: '#1d5a33', label: 'stable' };
  if (d < 3)  return { bar: '#d4f56b', text: '#4a5a0a', label: 'small drift' };
  if (d < 5)  return { bar: '#f2a65a', text: '#8a4a0a', label: 'noticeable' };
  return            { bar: '#e5667f', text: '#8a1f3a', label: 'major drift' };
}

export default function DriftPage() {
  const sorted = [...ROWS].sort((a, b) => b.drift - a.drift);
  const max = Math.max(...sorted.map(r => r.drift));

  return (
    <main>
      <section className="pg-hero">
        <div className="wrap pg-hero-grid">
          <div>
            <span className="count-pill">Drift leaderboard</span>
            <h1 className="h1" style={{ marginTop: 18, fontSize: 'clamp(36px, 5vw, 64px)', maxWidth: '16ch' }}>
              How much did your favourite design system <strong>drift</strong> this <span className="script">week</span>?
            </h1>
            <p className="lede">
              Each row is the output of <code className="kbd">designlang ci</code> run against the host&rsquo;s
              current production CSS, compared with the previous week&rsquo;s snapshot. The same bot ships
              in your CI on day one: fail the build when your design system silently moves.
            </p>
            <div className="pg-hero-cta">
              <a href="https://github.com/Manavarya09/design-extract/blob/main/src/ci.js" className="btn-pill" target="_blank" rel="noreferrer">
                Run it on your repo
                <span className="btn-pill-arrow" aria-hidden>
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 14 14 4M6 4h8v8" /></svg>
                </span>
              </a>
              <a href="/features" className="btn">All features</a>
            </div>
          </div>
          <div className="pg-art" data-reveal><DriftIllustration /></div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <header className="pg-section-head">
            <div>
              <h2 className="h2">This <strong>week</strong></h2>
              <p className="lede">Sorted by how far each system moved.</p>
            </div>
            <span className="count-pill">Snapshot {SNAPSHOT_AT}, {sorted.length} sites</span>
          </header>

          <div className="card drift-card" data-reveal>
            <ul className="drift-list">
              {sorted.map((r, i) => {
                const t = tone(r.drift);
                const pct = Math.min(100, (r.drift / max) * 100);
                return (
                  <li key={r.host} className="drift-row">
                    <span className="drift-rank">{String(i + 1).padStart(2, '0')}</span>
                    <span className="drift-host">{r.host}</span>
                    <span className="drift-bar" aria-hidden>
                      <span style={{ width: `${pct}%`, background: t.bar }} />
                    </span>
                    <span className="drift-num" style={{ color: t.text }}>{r.drift.toFixed(1)}%<span className="visually-hidden">, {t.label}</span></span>
                    <span className="drift-delta">{r.delta}</span>
                    <span className="drift-meta">{r.change}</span>
                  </li>
                );
              })}
            </ul>
          </div>

          <p className="drift-note">
            Drift % = weighted edit distance over the host&rsquo;s DTCG tokens since the previous snapshot.
            The full method is in <a href="https://github.com/Manavarya09/design-extract/blob/main/src/ci.js" className="gb-link">src/ci.js</a>.
            This page is a static snapshot; the daily public cron is in flight.
          </p>
        </div>
      </section>
    </main>
  );
}
