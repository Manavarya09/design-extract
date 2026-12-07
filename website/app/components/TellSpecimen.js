// A small drawing of each Slop Score tell, so the page shows what the
// detector looks for instead of only naming it. Keyed by detector id.
const DRAW = {
  // Drawn as SVG, not CSS, so the page showing the tells does not have them.
  'indigo-gradient': () => (
    <svg viewBox="0 0 100 60" className="sp-svg"><defs><linearGradient id="sp-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#6366f1" /><stop offset="1" stopColor="#a855f7" /></linearGradient></defs><rect x="14" y="10" width="72" height="40" rx="8" fill="url(#sp-g)" /></svg>
  ),
  'default-face-only': () => <span className="sp-face">Aa<small>Inter</small></span>,
  'hero-three-cards': () => (
    <span className="sp-hero"><i className="sp-hero-bar" /><span className="sp-hero-row"><i /><i /><i /></span></span>
  ),
  'glow-shadows': () => (
    <svg viewBox="0 0 100 60" className="sp-svg"><defs><filter id="sp-f" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5" /></filter></defs><rect x="28" y="17" width="44" height="26" rx="7" fill="#8b5cf6" opacity=".6" filter="url(#sp-f)" /><rect x="28" y="17" width="44" height="26" rx="7" fill="#fff" /></svg>
  ),
  'left-border-accent': () => (
    <svg viewBox="0 0 100 60" className="sp-svg"><g fill="#eceaf3"><rect x="16" y="12" width="68" height="15" rx="3" /><rect x="16" y="33" width="68" height="15" rx="3" /></g><g fill="#8b5cf6"><rect x="16" y="12" width="3.5" height="15" /><rect x="16" y="33" width="3.5" height="15" /></g></svg>
  ),
  'emoji-icons': () => <span className="sp-emoji" aria-hidden>🚀 ⚡️ ✨</span>,
  'uniform-radius': () => <span className="sp-radius"><i /><i /><i /><i /></span>,
  'stock-copy': () => <span className="sp-copy">Supercharge your workflow</span>,
  'default-palette': () => (
    <span className="sp-chips">{['#6366f1', '#64748b', '#f8fafc', '#0f172a'].map((c) => <i key={c} style={{ background: c }} />)}</span>
  ),
  'gradient-text': () => (
    <svg viewBox="0 0 100 60" className="sp-svg"><defs><linearGradient id="sp-gt" x1="0" x2="1"><stop offset="0" stopColor="#ff4d4d" /><stop offset="1" stopColor="#f9cb28" /></linearGradient></defs><text x="50" y="38" textAnchor="middle" fontSize="18" fontWeight="800" fill="url(#sp-gt)">Ship faster</text></svg>
  ),
  'hero-eyebrow-pill': () => (
    <svg viewBox="0 0 100 60" className="sp-svg"><rect x="30" y="10" width="40" height="10" rx="5" fill="#eceaf3" /><text x="50" y="17.5" textAnchor="middle" fontSize="6" fill="#55577a">New</text><rect x="16" y="27" width="68" height="8" rx="2" fill="#1b1d3a" /><rect x="26" y="40" width="48" height="8" rx="2" fill="#1b1d3a" /></svg>
  ),
  'accent-word-headline': () => (
    <svg viewBox="0 0 100 60" className="sp-svg"><text x="50" y="35" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1b1d3a">Design <tspan fill="#e11d48" fontStyle="italic">faster</tspan> now</text></svg>
  ),
  'tinted-icon-tiles': () => (
    <svg viewBox="0 0 100 60" className="sp-svg">{[18, 42, 66].map((x) => <g key={x}><rect x={x} y="18" width="18" height="18" rx="5" fill="#8b5cf6" opacity=".15" /><circle cx={x + 9} cy="27" r="4" fill="none" stroke="#8b5cf6" strokeWidth="1.6" /></g>)}</svg>
  ),
  'tracked-caps-labels': () => (
    <svg viewBox="0 0 100 60" className="sp-svg"><text x="18" y="24" fontSize="6" letterSpacing="2" fill="#8b5cf6">FEATURES</text><rect x="18" y="29" width="60" height="9" rx="2" fill="#1b1d3a" /><rect x="18" y="42" width="44" height="5" rx="2" fill="#c9c7d6" /></svg>
  ),
  'blurred-orbs': () => (
    <svg viewBox="0 0 100 60" className="sp-svg"><defs><filter id="sp-o"><feGaussianBlur stdDeviation="7" /></filter></defs><circle cx="34" cy="30" r="16" fill="#f0abfc" filter="url(#sp-o)" /><circle cx="64" cy="26" r="14" fill="#93c5fd" filter="url(#sp-o)" /></svg>
  ),
  'glass-cards': () => (
    <svg viewBox="0 0 100 60" className="sp-svg"><circle cx="40" cy="30" r="16" fill="#c4b5fd" /><rect x="34" y="16" width="44" height="30" rx="6" fill="#ffffff" opacity=".55" stroke="#fff" /></svg>
  ),
  'templated-display-face': () => <span className="sp-face sp-face-tight">Aa<small>Geist, tight</small></span>,
  'stat-strip': () => (
    <svg viewBox="0 0 100 60" className="sp-svg">{['10K+', '99.9%', '4.9★'].map((t, i) => <text key={t} x={18 + i * 32} y="34" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#1b1d3a">{t}</text>)}</svg>
  ),
  'most-popular-tier': () => (
    <svg viewBox="0 0 100 60" className="sp-svg"><rect x="10" y="16" width="24" height="32" rx="3" fill="#eceaf3" /><rect x="38" y="10" width="24" height="40" rx="3" fill="#1b1d3a" /><rect x="66" y="16" width="24" height="32" rx="3" fill="#eceaf3" /><rect x="42" y="14" width="16" height="4" rx="2" fill="#d4f56b" /></svg>
  ),
  'fade-up-everything': () => (
    <svg viewBox="0 0 100 60" className="sp-svg"><rect x="22" y="10" width="56" height="10" rx="2" fill="#1b1d3a" /><rect x="22" y="26" width="56" height="10" rx="2" fill="#1b1d3a" opacity=".45" /><rect x="22" y="44" width="56" height="10" rx="2" fill="#1b1d3a" opacity=".12" /><path d="M86 48v-12m-4 4 4-4 4 4" stroke="#8b5cf6" strokeWidth="1.6" fill="none" /></svg>
  ),
  'numbered-steps': () => (
    <svg viewBox="0 0 100 60" className="sp-svg">{['01', '02', '03'].map((t, i) => <text key={t} x={22 + i * 28} y="36" textAnchor="middle" fontSize="15" fontWeight="800" fill="#c9c7d6">{t}</text>)}</svg>
  ),
  'arrow-ctas': () => (
    <svg viewBox="0 0 100 60" className="sp-svg">{[14, 30].map((y) => <g key={y}><rect x="22" y={y} width="56" height="12" rx="6" fill="#1b1d3a" /><text x="50" y={y + 8.4} textAnchor="middle" fontSize="6" fill="#fff">Get started →</text></g>)}</svg>
  ),
  'ai-glyphs': () => (
    <svg viewBox="0 0 100 60" className="sp-svg"><path d="M30 18l3 9 9 3-9 3-3 9-3-9-9-3 9-3z" fill="none" stroke="#8b5cf6" strokeWidth="1.6" /><path d="M56 16l-8 16h8l-4 14 12-18h-8l4-12z" fill="none" stroke="#8b5cf6" strokeWidth="1.6" /><path d="M76 42c0-10 4-20 10-24-2 10-4 18-10 24zm0 0-4-4" fill="none" stroke="#8b5cf6" strokeWidth="1.6" /></svg>
  ),
  'fake-window-chrome': () => (
    <svg viewBox="0 0 100 60" className="sp-svg"><rect x="14" y="10" width="72" height="42" rx="5" fill="#fff" stroke="#d9d7e3" /><circle cx="22" cy="17" r="2.4" fill="#ff5f57" /><circle cx="29" cy="17" r="2.4" fill="#febc2e" /><circle cx="36" cy="17" r="2.4" fill="#28c840" /></svg>
  ),
  'stock-theme-tokens': () => <span className="sp-copy sp-mono">--radius: 0.5rem</span>,
  'centered-everything': () => <span className="sp-center"><i /><i /><i /><i /></span>,
};

export default function TellSpecimen({ id }) {
  const draw = DRAW[id];
  return <span className="sp" aria-hidden data-keep-radius>{draw ? draw() : null}</span>;
}
