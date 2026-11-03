// Shared pieces for the OpenGraph images: the light designlang look (grey
// page, navy ink, purple and lime) drawn with satori-safe flex boxes.

export const OG_SIZE = { width: 1200, height: 630 };
export const C = {
  bg: '#ececee',
  navy: '#1b1d3a',
  ink2: '#4a4e6a',
  purple: '#a66ef0',
  purpleBtn: '#8a4fe0',
  purpleSoft: '#c9a8f5',
  lime: '#d4f56b',
  white: '#ffffff',
};

// Plus Jakarta Sans at three weights (Light is the wordmark's), fetched from Google Fonts. If the fetch
// fails the image still renders in the built-in font.
export async function ogFonts() {
  try {
    const css = await fetch('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;800&display=swap').then((r) => r.text());
    const faces = [...css.matchAll(/font-weight:\s*(\d+);[\s\S]*?src:\s*url\(([^)]+)\)\s*format\('(?:truetype|opentype)'\)/g)];
    const out = [];
    for (const [, weight, url] of faces) {
      const data = await fetch(url).then((r) => r.arrayBuffer());
      out.push({ name: 'Jakarta', data, weight: Number(weight), style: 'normal' });
    }
    return out;
  } catch {
    return [];
  }
}

export const FONT = 'Jakarta, sans-serif';

// The brand mark: the dl ligature, one monoline stroke on a 64-unit grid.
export const MARK_PATH = 'M35 40A14 14 0 1 0 35 40.01M35 54V15A7.5 7.5 0 0 1 50 15V44A10 10 0 0 0 60 54';
export function Mark({ size = 44, color = C.purpleBtn }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64">
      <path d={MARK_PATH} fill="none" stroke={color} strokeWidth="8.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// The lockup, sized as on the site: the mark box is 0.877em, its baseline is
// 0.137em above the box bottom, and the name in Jakarta Light starts 0.307em
// after it. Satori has no baseline alignment, so the mark is nudged down by
// hand to sit on the text baseline.
const WORD = 40;
export function Brand({ right }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'flex-end' }}>
        <div style={{ display: 'flex', marginRight: WORD * 0.307, marginBottom: -WORD * 0.137 + WORD * 0.2 }}>
          <Mark size={WORD * 0.877} />
        </div>
        <span style={{ fontSize: WORD, fontWeight: 300, color: C.navy, letterSpacing: WORD * 0.012, lineHeight: 1.2 }}>designlang</span>
      </div>
      {right ? (
        <div style={{ display: 'flex', alignItems: 'center', height: 44, padding: '0 20px', borderRadius: 999, background: C.white, fontSize: 22, color: C.ink2 }}>{right}</div>
      ) : null}
    </div>
  );
}

// A whole card for text pages (guides, docs, hubs): a two-weight headline,
// a summary, and a coloured panel holding up to three command or label chips.
// panel: 'lime' | 'purple' | 'navy'.
export function TextCard({ path, lead, strong, summary, chips = [], panel = 'lime' }) {
  const bg = panel === 'purple' ? C.purpleSoft : panel === 'navy' ? C.navy : C.lime;
  const chipBg = [C.navy, C.white, panel === 'purple' ? C.lime : C.purpleSoft];
  const chipFg = [C.white, C.navy, C.navy];
  const long = `${lead || ''}${strong || ''}`.length > 34;
  return (
    <Frame>
      <Brand right={path} />
      <div style={{ display: 'flex', flex: 1, alignItems: 'center', gap: 40, marginTop: 24 }}>
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', fontSize: long ? 60 : 78, lineHeight: 1.06, letterSpacing: -2.5, color: C.navy }}>
            {lead ? <span style={{ fontWeight: 400 }}>{lead}&nbsp;</span> : null}
            {strong ? <span style={{ fontWeight: 800 }}>{strong}</span> : null}
          </div>
          {summary ? (
            <div style={{ display: 'flex', marginTop: 24, fontSize: 26, lineHeight: 1.4, color: C.ink2, maxWidth: 600 }}>{summary}</div>
          ) : null}
        </div>
        {chips.length ? (
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 16, width: 400, height: 340, borderRadius: 40, background: bg, padding: 32 }}>
            {chips.slice(0, 3).map((c, i) => (
              <div key={c} style={{ display: 'flex', padding: '16px 22px', borderRadius: 18, background: chipBg[i], color: chipFg[i], fontSize: 24, fontWeight: 800 }}>{c}</div>
            ))}
          </div>
        ) : null}
      </div>
    </Frame>
  );
}

// Outer frame shared by every image.
export function Frame({ children }) {
  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: C.bg, color: C.navy, padding: 56, fontFamily: FONT }}>
      {children}
    </div>
  );
}
