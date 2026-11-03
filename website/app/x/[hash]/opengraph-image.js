import { ImageResponse } from 'next/og';
import { getCachedByHash } from '../../../lib/cache';
import { OG_SIZE, C, Brand, Frame, ogFonts } from '../../og-card';

export const runtime = 'nodejs';
export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = 'designlang: extracted design system';

function pickPalette(design) {
  const all = (design?.colors?.all || []).map((c) => c.hex).filter(Boolean);
  const seen = new Set();
  const out = [];
  for (const hex of all) {
    const k = String(hex).toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(hex);
    if (out.length >= 6) break;
  }
  return out.length > 0 ? out : ['#8a4fe0', '#a66ef0', '#c9a8f5', '#d4f56b', '#1b1d3a', '#ffffff'];
}

export default async function og({ params }) {
  const { hash } = await params;
  const cached = await getCachedByHash(hash).catch(() => null);
  const design = cached?.design || null;
  const url = design?.meta?.url || 'https://designlang.app';
  const host = (() => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return 'designlang.app'; } })();
  const title = design?.meta?.title || host;
  const palette = pickPalette(design);
  const colors = design?.colors?.all?.length ?? '?';
  const grade = design?.score?.grade || '-';
  const family = design?.typography?.families?.[0]?.name || 'system type';
  const pills = [`${colors} colors`, family, `grade ${grade}`];
  const fonts = await ogFonts();

  return new ImageResponse(
    (
      <Frame>
        <Brand right={host} />
        <div style={{ display: 'flex', flexDirection: 'column', marginTop: 40 }}>
          <div style={{ display: 'flex', alignSelf: 'flex-start', height: 40, alignItems: 'center', padding: '0 18px', borderRadius: 20, background: C.lime, fontSize: 22, fontWeight: 800, color: C.navy }}>
            Extracted design system
          </div>
          <div style={{ display: 'flex', marginTop: 22, fontSize: 84, fontWeight: 800, lineHeight: 1.02, letterSpacing: -3, maxWidth: 1080 }}>
            {String(title).slice(0, 44)}
          </div>
        </div>
        <div style={{ display: 'flex', marginTop: 40, borderRadius: 28, overflow: 'hidden', height: 120, background: C.white }}>
          {palette.map((hex, i) => (
            <div key={i} style={{ flex: 1, background: hex, display: 'flex' }} />
          ))}
        </div>
        <div style={{ display: 'flex', marginTop: 'auto', gap: 14 }}>
          {pills.map((p) => (
            <div key={p} style={{ display: 'flex', alignItems: 'center', height: 52, padding: '0 24px', borderRadius: 26, background: C.white, fontSize: 24, color: C.navy }}>{p}</div>
          ))}
        </div>
      </Frame>
    ),
    { ...OG_SIZE, fonts }
  );
}
