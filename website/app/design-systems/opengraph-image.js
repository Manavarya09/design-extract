import { ImageResponse } from 'next/og';
import { OG_SIZE, C, Brand, Frame, ogFonts } from '../og-card';
import { publishedBrands } from '../../lib/brands/brands.js';

export const dynamic = 'force-static';
export const runtime = 'nodejs';
export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = 'Design systems of real websites, shown as rows of their primary colors, by designlang.';

export default async function Image() {
  const fonts = await ogFonts();
  const brands = publishedBrands().filter((b) => b.colors.primary).slice(0, 16);
  return new ImageResponse(
    (
      <Frame>
        <Brand right="designlang.app/design-systems" />
        <div style={{ display: 'flex', flex: 1, alignItems: 'center', gap: 40, marginTop: 24 }}>
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', fontSize: 84, lineHeight: 1.04, letterSpacing: -3, color: C.navy }}>
              <span style={{ fontWeight: 400 }}>Design&nbsp;</span>
              <span style={{ fontWeight: 800 }}>systems</span>
            </div>
            <div style={{ display: 'flex', marginTop: 24, fontSize: 28, lineHeight: 1.4, color: C.ink2, maxWidth: 520 }}>
              {`Colors, fonts and tokens of ${publishedBrands().length} real websites, measured and downloadable.`}
            </div>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, width: 440, padding: 24, borderRadius: 40, background: C.lime }}>
            {brands.map((b) => (
              <div key={b.page} style={{ display: 'flex', alignItems: 'flex-end', width: 86, height: 86, padding: 8, borderRadius: 20, background: b.colors.primary, border: '2px solid rgba(27,29,58,0.12)' }} />
            ))}
          </div>
        </div>
      </Frame>
    ),
    { ...OG_SIZE, fonts },
  );
}
