// Flat line illustrations for the feature cards: 2px navy strokes, purple
// and lime fills, all on the same 160×120 canvas so cards line up.

const NAVY = '#1b1d3a';
const PURPLE = '#a66ef0';
const LIME = '#d4f56b';
const WHITE = '#ffffff';

const base = { viewBox: '0 0 160 120', fill: 'none', stroke: NAVY, strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };

// A browser window being read: a magnifier over the page's swatches.
export function ReadIllustration({ className }) {
  return (
    <svg className={className} {...base}>
      <rect x="10" y="14" width="112" height="84" rx="12" fill={WHITE} />
      <path d="M10 34h112" />
      <circle cx="22" cy="24" r="2.5" fill={NAVY} stroke="none" />
      <circle cx="31" cy="24" r="2.5" fill={NAVY} stroke="none" />
      <rect x="22" y="46" width="22" height="22" rx="6" fill={PURPLE} />
      <rect x="50" y="46" width="22" height="22" rx="6" fill={LIME} />
      <rect x="78" y="46" width="22" height="22" rx="6" fill={NAVY} />
      <path d="M22 80h56M22 88h36" />
      <circle cx="118" cy="78" r="20" fill={LIME} />
      <path d="M132 92l16 16" strokeWidth="4" />
    </svg>
  );
}

// A token tree: a primitive feeding a semantic token feeding a component.
export function TokensIllustration({ className }) {
  return (
    <svg className={className} {...base}>
      <rect x="14" y="12" width="64" height="26" rx="13" fill={WHITE} />
      <circle cx="30" cy="25" r="6" fill={PURPLE} />
      <path d="M42 25h24" />
      <path d="M46 38v18h18" />
      <rect x="64" y="44" width="70" height="26" rx="13" fill={WHITE} />
      <circle cx="80" cy="57" r="6" fill={PURPLE} />
      <path d="M92 57h30" />
      <path d="M96 70v18h14" />
      <rect x="110" y="78" width="40" height="26" rx="13" fill={PURPLE} />
      <path d="M122 91h16" stroke={WHITE} />
    </svg>
  );
}

// A desktop and a phone showing the same palette: one run, every platform.
export function PlatformsIllustration({ className }) {
  return (
    <svg className={className} {...base}>
      <rect x="10" y="12" width="100" height="70" rx="10" fill={WHITE} />
      <path d="M44 98h32M60 82v16" />
      <rect x="22" y="26" width="34" height="10" rx="5" fill={PURPLE} />
      <path d="M22 48h60M22 58h44" />
      <rect x="104" y="34" width="44" height="76" rx="10" fill={WHITE} />
      <rect x="114" y="50" width="24" height="10" rx="5" fill={PURPLE} />
      <path d="M114 72h24M114 82h16" />
      <circle cx="126" cy="100" r="3" fill={NAVY} stroke="none" />
    </svg>
  );
}

// An editor window with a tool call in it: the MCP server.
export function EditorIllustration({ className }) {
  return (
    <svg className={className} {...base}>
      <rect x="12" y="12" width="136" height="92" rx="12" fill={WHITE} />
      <path d="M12 32h136M46 32v72" />
      <path d="M22 46h14M22 56h10M22 66h14" />
      <path d="M58 46h40M58 58h28" />
      <rect x="58" y="70" width="78" height="22" rx="11" fill={LIME} />
      <path d="M70 81h40" />
      <circle cx="126" cy="81" r="4" fill={PURPLE} />
    </svg>
  );
}

// Aa on a failing and a passing background: contrast fixed by a hue shift.
export function ContrastIllustration({ className }) {
  return (
    <svg className={className} {...base}>
      <rect x="10" y="22" width="62" height="62" rx="14" fill={PURPLE} />
      <text x="41" y="62" textAnchor="middle" fontSize="26" fontWeight="700" fill="#c9a8f5" stroke="none" fontFamily="inherit">Aa</text>
      <path d="M80 53h14m-6-6 6 6-6 6" />
      <rect x="100" y="22" width="52" height="62" rx="14" fill={PURPLE} />
      <text x="126" y="62" textAnchor="middle" fontSize="26" fontWeight="700" fill={NAVY} stroke="none" fontFamily="inherit">Aa</text>
      <rect x="104" y="92" width="44" height="18" rx="9" fill={LIME} />
      <path d="M118 101l4 4 8-8" />
    </svg>
  );
}

// A build log with checks: the drift bot, drawn for a navy card.
export function DriftIllustration({ className }) {
  return (
    <svg className={className} {...base} stroke={LIME}>
      <rect x="14" y="14" width="132" height="92" rx="12" stroke="rgba(255,255,255,0.3)" />
      <path d="M28 38l5 5 10-10" />
      <path d="M54 38h64" stroke="rgba(255,255,255,0.55)" />
      <path d="M28 60l5 5 10-10" />
      <path d="M54 60h48" stroke="rgba(255,255,255,0.55)" />
      <circle cx="35" cy="84" r="7" fill={PURPLE} stroke="none" />
      <path d="M54 84h72" stroke="rgba(255,255,255,0.55)" />
    </svg>
  );
}
