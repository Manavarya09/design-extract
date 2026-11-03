// Mock UIs for the flagship feature pages, drawn in SVG so they stay sharp
// and weigh almost nothing. Same language as Illustrations.js: 2px navy
// strokes, purple and lime fills. The ill-* classes loop gently once the
// parent [data-reveal] block is in view (globals.css, under html.js-anim) and
// sit still without JS or with reduced motion.
//
// Numbers shown are illustrative shapes, not measurements. The planned
// features show a range ("0 to 100") rather than a score.

const NAVY = '#1b1d3a';
const PURPLE = '#a66ef0';
const SOFT = '#c9a8f5';
const TINT = '#ece2fc';
const LIME = '#d4f56b';
const WHITE = '#ffffff';
const GREY = '#f2f2f4';

const base = { viewBox: '0 0 360 260', fill: 'none', stroke: NAVY, strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', role: 'img' };
const d = (s) => ({ '--d': `${s}s` });
const text = { fill: NAVY, stroke: 'none', fontFamily: 'var(--ff-sans)', fontWeight: 700 };

function Frame({ label, children, className }) {
  return (
    <svg className={className} {...base} aria-label={label}>
      <title>{label}</title>
      {children}
    </svg>
  );
}

function Time() {
  const dots = [
    { x: 44, c: ['#d4f56b', '#1b1d3a'] },
    { x: 112, c: ['#a66ef0', '#d4f56b'] },
    { x: 180, c: ['#a66ef0', '#c9a8f5'] },
    { x: 248, c: ['#1b1d3a', '#a66ef0'] },
    { x: 316, c: ['#8a4fe0', '#d4f56b'] },
  ];
  const years = ['2016', '2018', '2020', '2022', '2024'];
  return (
    <Frame label="A timeline of five archived captures, each with a small palette that changes from one to the next.">
      <rect x="12" y="20" width="336" height="190" rx="18" fill={WHITE} />
      {dots.map((p, i) => (
        <g key={p.x} className="ill-pop" style={d(i * 0.25)}>
          <rect x={p.x - 26} y="42" width="52" height="68" rx="10" fill={GREY} />
          <rect x={p.x - 18} y="50" width="36" height="22" rx="6" fill={p.c[0]} />
          <rect x={p.x - 18} y="78" width="17" height="24" rx="6" fill={p.c[1]} />
          <path d={`M${p.x + 3} 84h14M${p.x + 3} 92h10`} strokeWidth="2.5" />
        </g>
      ))}
      <path className="ill-draw" pathLength="1" d="M30 150H330" strokeWidth="3" />
      {dots.map((p, i) => (
        <g key={`t${p.x}`}>
          <circle cx={p.x} cy="150" r="7" fill={i === 3 ? LIME : WHITE} />
          <text x={p.x} y="182" textAnchor="middle" fontSize="12" {...text}>{years[i]}</text>
        </g>
      ))}
      <g className="ill-slide" style={d(0.4)}>
        <path d="M248 112v26" strokeDasharray="3 4" />
      </g>
      <rect x="12" y="222" width="336" height="26" rx="13" fill={LIME} />
      <text x="180" y="239" textAnchor="middle" fontSize="12.5" {...text}>Rebrand between 2020 and 2022</text>
    </Frame>
  );
}

function Debt() {
  const rows = [['Colour', 168, PURPLE], ['Spacing', 118, SOFT], ['Radius', 142, PURPLE], ['Type', 96, SOFT]];
  return (
    <Frame label="A gauge reading from 0 to 100 above four category bars. A sketch of the planned score, not a measurement.">
      <rect x="12" y="14" width="336" height="232" rx="18" fill={WHITE} />
      <path d="M74 132a56 56 0 0 1 112 0" strokeWidth="12" stroke={GREY} />
      <path className="ill-draw" pathLength="1" d="M74 132a56 56 0 0 1 112 0" strokeWidth="12" stroke={PURPLE} strokeDasharray="1" style={{ ...d(0.1) }} />
      <text x="130" y="124" textAnchor="middle" fontSize="22" {...text}>0 to 100</text>
      <text x="130" y="146" textAnchor="middle" fontSize="11" {...text} fontWeight={600}>planned score</text>
      <g transform="translate(212 40)">
        <rect width="120" height="30" rx="15" fill={LIME} />
        <text x="60" y="20" textAnchor="middle" fontSize="12" {...text}>Not built yet</text>
      </g>
      {rows.map(([label, w, c], i) => (
        <g key={label} transform={`translate(32 ${166 + i * 20})`}>
          <text x="0" y="11" fontSize="11.5" {...text} fontWeight={600}>{label}</text>
          <rect x="70" y="2" width="248" height="12" rx="6" fill={GREY} strokeWidth="0" />
          <rect className="ill-fill" style={d(i * 0.2)} x="70" y="2" width={w} height="12" rx="6" fill={c} strokeWidth="0" />
        </g>
      ))}
    </Frame>
  );
}

function Monitor() {
  return (
    <Frame label="A flat line with one step up, followed by a confirmed-change alert.">
      <rect x="12" y="14" width="336" height="150" rx="18" fill={WHITE} />
      <path d="M32 140H328M32 100H328M32 60H328" stroke={GREY} />
      <path className="ill-draw" pathLength="1" d="M32 122H120L128 118H196L204 70H328" strokeWidth="3" />
      <g className="ill-pulse" style={d(0.2)}>
        <circle cx="204" cy="70" r="9" fill={LIME} />
      </g>
      {[32, 82, 132, 182, 232, 282].map((x, i) => (
        <circle key={x} cx={x} cy="152" r="3.5" fill={i === 4 ? PURPLE : NAVY} stroke="none" />
      ))}
      <g className="ill-slide" style={d(0.5)}>
        <rect x="30" y="180" width="300" height="64" rx="16" fill={LIME} />
        <circle cx="62" cy="212" r="14" fill={WHITE} />
        <path d="M55 212l5 5 9-10" strokeWidth="3" />
        <text x="88" y="208" fontSize="13.5" {...text}>Primary colour changed</text>
        <text x="88" y="227" fontSize="11.5" {...text} fontWeight={600}>Confirmed on a second read</text>
      </g>
    </Frame>
  );
}

function Context() {
  return (
    <Frame label="An editor window where an agent asks for the nearest brand token and a hex value is replaced by a token.">
      <rect x="12" y="14" width="336" height="232" rx="18" fill={NAVY} />
      <circle cx="34" cy="34" r="4" fill={LIME} stroke="none" />
      <circle cx="48" cy="34" r="4" fill={SOFT} stroke="none" />
      <circle cx="62" cy="34" r="4" fill={WHITE} stroke="none" />
      <g stroke="#6b6e96">
        <path d="M32 66h60M32 88h96M32 132h84M32 154h112" />
      </g>
      <rect className="ill-pop" style={d(0.1)} x="28" y="102" width="188" height="22" rx="8" fill="#3a2c66" stroke="none" />
      <text x="38" y="117" fontSize="12" fill="#e9d9ff" stroke="none" fontFamily="var(--ff-mono)">color: #5b4cf0;</text>
      <g className="ill-slide" style={d(0.6)}>
        <rect x="150" y="170" width="184" height="62" rx="14" fill={WHITE} stroke="none" />
        <text x="164" y="192" fontSize="11.5" {...text}>find_nearest_token</text>
        <rect x="164" y="202" width="22" height="22" rx="7" fill={PURPLE} />
        <text x="196" y="217" fontSize="12" fill={NAVY} stroke="none" fontFamily="var(--ff-mono)">color-primary</text>
      </g>
      <path className="ill-draw" pathLength="1" d="M190 112c40 0 36 40-6 58" stroke={LIME} strokeWidth="2.5" style={d(0.4)} />
    </Frame>
  );
}

function Deep() {
  const groups = [
    { x: 70, c: PURPLE, n: 4 },
    { x: 180, c: LIME, n: 5 },
    { x: 290, c: SOFT, n: 3 },
  ];
  return (
    <Frame label="A site's pages fan out from one root into three template groups, with a few pages sampled from each.">
      <rect x="12" y="14" width="336" height="232" rx="18" fill={WHITE} />
      <rect x="130" y="30" width="100" height="30" rx="15" fill={NAVY} />
      <text x="180" y="50" textAnchor="middle" fontSize="12" fill={WHITE} stroke="none" fontFamily="var(--ff-sans)" fontWeight={700}>example.com</text>
      {groups.map((g, gi) => (
        <g key={g.x}>
          <path className="ill-draw" pathLength="1" style={d(gi * 0.2)} d={`M180 60V78H${g.x}V100`} />
          <rect x={g.x - 42} y="100" width="84" height="26" rx="13" fill={g.c} />
          <text x={g.x} y="117" textAnchor="middle" fontSize="11" {...text}>template {gi + 1}</text>
          {Array.from({ length: g.n }).map((_, i) => {
            const sampled = i < 3;
            const cx = g.x - 32 + (i % 3) * 32;
            const cy = 152 + Math.floor(i / 3) * 34;
            return (
              <g key={i} className={sampled ? 'ill-pop' : undefined} style={d(0.5 + gi * 0.2 + i * 0.1)}>
                <rect x={cx - 11} y={cy - 12} width="22" height="26" rx="6" fill={sampled ? WHITE : GREY} strokeDasharray={sampled ? undefined : '3 3'} />
                {sampled && <path d={`M${cx - 5} ${cy}h10M${cx - 5} ${cy + 6}h6`} strokeWidth="1.8" />}
              </g>
            );
          })}
        </g>
      ))}
      <text x="180" y="236" textAnchor="middle" fontSize="12" {...text} fontWeight={600}>3 sampled per template</text>
    </Frame>
  );
}

function Clone() {
  return (
    <Frame label="Two page frames side by side. The right one is a clone with a dashed region marked for repair, and a score badge reading 0 to 100.">
      <rect x="12" y="20" width="156" height="170" rx="16" fill={WHITE} />
      <rect x="192" y="20" width="156" height="170" rx="16" fill={WHITE} />
      <text x="90" y="212" textAnchor="middle" fontSize="12" {...text}>Source</text>
      <text x="270" y="212" textAnchor="middle" fontSize="12" {...text}>Clone</text>
      {[12, 192].map((x, i) => (
        <g key={x}>
          <rect x={x + 14} y="36" width="128" height="30" rx="10" fill={PURPLE} />
          <rect x={x + 14} y="76" width="58" height="46" rx="10" fill={GREY} />
          <rect x={x + 84} y="76" width="58" height="46" rx="10" fill={i ? SOFT : GREY} />
          <path d={`M${x + 14} 138h96M${x + 14} 150h70`} />
          <rect x={x + 14} y="162" width="52" height="16" rx="8" fill={LIME} />
        </g>
      ))}
      <rect className="ill-pulse" style={d(0.3)} x="274" y="72" width="76" height="54" rx="10" stroke={PURPLE} strokeDasharray="5 4" strokeWidth="2.5" />
      <g className="ill-pop" style={d(0.6)}>
        <rect x="112" y="226" width="136" height="28" rx="14" fill={LIME} />
        <text x="180" y="245" textAnchor="middle" fontSize="12.5" {...text}>Fidelity 0 to 100</text>
      </g>
    </Frame>
  );
}

function Compete() {
  const rows = [
    ['You', [PURPLE, LIME, NAVY, SOFT], true],
    ['Rival A', [NAVY, PURPLE, SOFT, WHITE], false],
    ['Rival B', ['#8a4fe0', SOFT, LIME, GREY], false],
    ['Rival C', [LIME, NAVY, GREY, PURPLE], false],
    ['Rival D', [SOFT, PURPLE, NAVY, LIME], false],
  ];
  return (
    <Frame label="Five rows of palette strips, your own site highlighted, with one rival flagged as changed this week.">
      <rect x="12" y="14" width="336" height="232" rx="18" fill={WHITE} />
      {rows.map(([name, cols, you], i) => (
        <g key={name} className="ill-slide" style={d(i * 0.12)} transform={`translate(0 ${i * 42})`}>
          <rect x="24" y="26" width="312" height="34" rx="12" fill={you ? TINT : GREY} strokeWidth={you ? 2 : 0} />
          <text x="38" y="48" fontSize="12.5" {...text}>{name}</text>
          {cols.map((c, k) => <rect key={k} x={140 + k * 36} y="32" width="30" height="22" rx="7" fill={c} />)}
        </g>
      ))}
      <g className="ill-pulse" style={d(0.4)} transform="translate(0 84)">
        <rect x="286" y="20" width="56" height="20" rx="10" fill={LIME} />
        <text x="314" y="34" textAnchor="middle" fontSize="10.5" {...text}>changed</text>
      </g>
    </Frame>
  );
}

function Agency() {
  return (
    <Frame label="A branded report page next to a bulk list of URLs with check marks and an API key chip.">
      <rect x="12" y="16" width="172" height="228" rx="16" fill={WHITE} />
      <rect x="26" y="30" width="34" height="34" rx="10" fill={LIME} />
      <text x="43" y="52" textAnchor="middle" fontSize="14" {...text}>A</text>
      <text x="68" y="52" fontSize="13" {...text}>Your studio</text>
      <rect x="26" y="78" width="144" height="46" rx="10" fill={PURPLE} />
      {[0, 1, 2, 3].map((i) => <circle key={i} cx={46 + i * 28} cy="101" r="9" fill={[LIME, WHITE, NAVY, SOFT][i]} />)}
      <path d="M26 142h120M26 156h90M26 170h110" />
      <rect x="26" y="190" width="70" height="38" rx="10" fill={GREY} />
      <rect x="104" y="190" width="66" height="38" rx="10" fill={TINT} />
      <rect x="198" y="16" width="150" height="150" rx="16" fill={WHITE} />
      {[0, 1, 2, 3].map((i) => (
        <g key={i} className="ill-pop" style={d(0.2 + i * 0.25)}>
          <rect x="210" y={30 + i * 33} width="126" height="24" rx="12" fill={GREY} strokeWidth="0" />
          <path d={`M222 ${42 + i * 33}h56`} />
          <circle cx="318" cy={42 + i * 33} r="8" fill={LIME} />
          <path d={`M314 ${42 + i * 33}l3 3 5-6`} strokeWidth="2" />
        </g>
      ))}
      <rect x="198" y="182" width="150" height="62" rx="16" fill={NAVY} />
      <text x="212" y="206" fontSize="11.5" fill={LIME} stroke="none" fontFamily="var(--ff-mono)">POST /api/v1/extract</text>
      <rect x="212" y="216" width="104" height="16" rx="8" fill="#3a3d6c" stroke="none" />
      <text x="222" y="228" fontSize="10" fill={WHITE} stroke="none" fontFamily="var(--ff-mono)">Bearer dla_...</text>
    </Frame>
  );
}

const ART = {
  'time-machine': Time,
  'design-debt': Debt,
  monitoring: Monitor,
  'brand-context': Context,
  'deep-crawl': Deep,
  'verified-clone': Clone,
  'competitor-watch': Compete,
  agency: Agency,
};

export default function FeatureArt({ slug, className }) {
  const Art = ART[slug];
  if (!Art) return null;
  return <div className={className}><Art /></div>;
}
