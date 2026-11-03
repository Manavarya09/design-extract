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

// Plus Jakarta Sans at two weights, fetched from Google Fonts. If the fetch
// fails the image still renders in the built-in font.
export async function ogFonts() {
  try {
    const css = await fetch('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;800&display=swap').then((r) => r.text());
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

// The brand mark: a purple card over a tilted lime one.
export function Mark({ size = 44 }) {
  const s = size;
  return (
    <div style={{ position: 'relative', width: s, height: s, display: 'flex' }}>
      <div style={{ position: 'absolute', left: s * 0.28, top: s * 0.28, width: s * 0.62, height: s * 0.62, borderRadius: s * 0.16, background: C.lime, transform: 'rotate(8deg)', display: 'flex' }} />
      <div style={{ position: 'absolute', left: s * 0.09, top: s * 0.09, width: s * 0.62, height: s * 0.62, borderRadius: s * 0.16, background: C.purpleBtn, display: 'flex' }} />
    </div>
  );
}

export function Brand({ right }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <Mark />
        <span style={{ fontSize: 34, fontWeight: 800, color: C.navy, letterSpacing: -1 }}>designlang</span>
      </div>
      {right ? (
        <div style={{ display: 'flex', alignItems: 'center', height: 44, padding: '0 20px', borderRadius: 999, background: C.white, fontSize: 22, color: C.ink2 }}>{right}</div>
      ) : null}
    </div>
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
