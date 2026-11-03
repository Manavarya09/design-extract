import { ImageResponse } from 'next/og';
import { OG_SIZE, C, Brand, Frame, ogFonts } from '../../og-card';
import { publishedBrands, getBrand } from '../../../lib/brands/brands.js';

export const dynamic = 'force-static';
export const runtime = 'nodejs';
export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = 'A brand design system as measured by designlang: its name, main font and a grid of its real colors.';

export function generateStaticParams() {
  return publishedBrands().map((b) => ({ brand: b.page }));
}

export default async function Image({ params }) {
  const { brand } = await params;
  const b = getBrand(brand);
  const fonts = await ogFonts();
  const sw = b ? [...b.colors.roles.map((r) => r.hex), ...b.colors.neutrals.map((x) => x.hex)].slice(0, 6) : [];
  return new ImageResponse(
    (
      <Frame>
        <Brand right="designlang.app/design-system" />
        <div style={{ display: 'flex', flex: 1, alignItems: 'center', gap: 40, marginTop: 24 }}>
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', fontSize: 80, lineHeight: 1.04, letterSpacing: -3, color: C.navy }}>
              <span style={{ fontWeight: 800 }}>{b ? b.name : ''}&nbsp;</span>
              <span style={{ fontWeight: 400 }}>design system</span>
            </div>
            <div style={{ display: 'flex', marginTop: 26, fontSize: 28, lineHeight: 1.4, color: C.ink2, maxWidth: 580 }}>
              {b ? `${b.fonts[0] ? b.fonts[0].family : ''}${b.fonts[0] && b.colors.primary ? ' · ' : ''}${b.colors.primary || ''} · ${b.typeScale.length} sizes` : ''}
            </div>
            <div style={{ display: 'flex', marginTop: 28 }}>
              <div style={{ display: 'flex', padding: '14px 22px', borderRadius: 18, background: C.navy, color: C.white, fontSize: 24, fontWeight: 800 }}>{b ? `npx designlang ${b.host}` : ''}</div>
            </div>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, width: 420, padding: 24, borderRadius: 40, background: C.white }}>
            {sw.map((hex, i) => (
              <div key={hex + i} style={{ display: 'flex', flexDirection: 'column', width: 112, gap: 8 }}>
                <div style={{ display: 'flex', width: 112, height: 112, borderRadius: 22, background: hex, border: '2px solid rgba(27,29,58,0.12)' }} />
                <span style={{ fontSize: 18, color: C.ink2 }}>{hex}</span>
              </div>
            ))}
          </div>
        </div>
      </Frame>
    ),
    { ...OG_SIZE, fonts },
  );
}
