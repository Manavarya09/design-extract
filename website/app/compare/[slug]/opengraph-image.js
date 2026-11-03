import { ImageResponse } from 'next/og';
import { OG_SIZE, C, Brand, Frame, ogFonts } from '../../og-card';
import { COMPARE_ORDER, getComparison } from '../../../lib/marketing/compare.js';

export const dynamic = 'force-static';
export const runtime = 'nodejs';
export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = 'designlang compared with another tool: two cards, one lime and one purple, on a grey page.';

export function generateStaticParams() {
  return COMPARE_ORDER.map((slug) => ({ slug }));
}

export default async function Image({ params }) {
  const { slug } = await params;
  const c = getComparison(slug);
  const fonts = await ogFonts();
  return new ImageResponse(
    (
      <Frame>
        <Brand right="designlang.app/compare" />
        <div style={{ display: 'flex', flex: 1, alignItems: 'center', gap: 36, marginTop: 24 }}>
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', fontSize: 78, lineHeight: 1.04, letterSpacing: -3, color: C.navy }}>
              <span style={{ fontWeight: 400 }}>designlang vs&nbsp;</span>
              <span style={{ fontWeight: 800 }}>{c ? c.name : ''}</span>
            </div>
            <div style={{ display: 'flex', marginTop: 24, fontSize: 28, lineHeight: 1.4, color: C.ink2, maxWidth: 600 }}>
              A sourced comparison. No claim without a source.
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18, width: 360 }}>
            <div style={{ display: 'flex', alignItems: 'center', height: 150, borderRadius: 32, background: C.lime, padding: '0 32px', fontSize: 40, fontWeight: 800, color: C.navy }}>designlang</div>
            <div style={{ display: 'flex', alignItems: 'center', height: 150, borderRadius: 32, background: C.purpleSoft, padding: '0 32px', fontSize: 40, fontWeight: 800, color: C.navy }}>{c ? c.name : ''}</div>
          </div>
        </div>
      </Frame>
    ),
    { ...OG_SIZE, fonts },
  );
}
