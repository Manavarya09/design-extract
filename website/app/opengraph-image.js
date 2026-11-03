import { ImageResponse } from 'next/og';
import { OG_SIZE, C, Brand, Frame, ogFonts } from './og-card';

export const dynamic = 'force-static';

export const runtime = 'nodejs';
export const alt =
  'designlang: read any website’s design system and take it into Tailwind, Figma, native apps and your AI editor. A lime panel of extracted colour swatches and a type sample.';
export const size = OG_SIZE;
export const contentType = 'image/png';

const SWATCHES = ['#533afd', '#061b31', '#64748d', '#e5edf5'];

export default async function OpengraphImage() {
  const fonts = await ogFonts();
  return new ImageResponse(
    (
      <Frame>
        <Brand right="designlang.app" />
        <div style={{ display: 'flex', flex: 1, alignItems: 'center', gap: 40, marginTop: 24 }}>
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', fontSize: 76, lineHeight: 1.04, letterSpacing: -3, color: C.navy }}>
              <span style={{ fontWeight: 400 }}>Read any site’s&nbsp;</span>
              <span style={{ fontWeight: 800 }}>design system</span>
            </div>
            <div style={{ display: 'flex', marginTop: 24, fontSize: 28, lineHeight: 1.4, color: C.ink2, maxWidth: 560 }}>
              Into Tailwind, Figma, native apps and your AI editor. Free CLI.
            </div>
            <div style={{ display: 'flex', marginTop: 32 }}>
              <div style={{ display: 'flex', alignItems: 'center', height: 64, padding: '0 10px 0 30px', borderRadius: 999, background: C.navy, color: C.white, fontSize: 26, fontWeight: 800, gap: 18 }}>
                npx designlang stripe.com
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 46, height: 46, borderRadius: 23, background: C.lime, color: C.navy, fontSize: 26 }}>→</div>
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', position: 'relative', width: 400, height: 400, borderRadius: 40, background: C.lime }}>
            <div style={{ position: 'absolute', left: 36, top: 44, width: 250, height: 160, borderRadius: 24, background: C.white, display: 'flex', flexWrap: 'wrap', padding: 18, gap: 10 }}>
              {SWATCHES.map((c) => (
                <div key={c} style={{ width: 98, height: 54, borderRadius: 12, background: c, display: 'flex' }} />
              ))}
            </div>
            <div style={{ position: 'absolute', right: 30, top: 150, width: 170, height: 150, borderRadius: 24, background: C.navy, display: 'flex', flexDirection: 'column', padding: 20 }}>
              <div style={{ display: 'flex', fontSize: 72, fontWeight: 400, color: C.white, lineHeight: 1 }}>Aa</div>
              <div style={{ display: 'flex', fontSize: 20, color: C.lime, marginTop: 10, fontWeight: 800 }}>Sohne 300</div>
            </div>
            <div style={{ position: 'absolute', left: 60, bottom: 40, display: 'flex', alignItems: 'center', height: 52, padding: '0 22px', borderRadius: 26, background: C.purpleSoft, fontSize: 22, fontWeight: 800, color: C.navy }}>
              color-primary
            </div>
          </div>
        </div>
      </Frame>
    ),
    { ...OG_SIZE, fonts }
  );
}
