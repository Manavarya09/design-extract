import { ImageResponse } from 'next/og';
import { OG_SIZE, C, Brand, Frame, ogFonts } from '../og-card';

export const runtime = 'nodejs';
export const alt = 'designlang: watch a real browser read any website’s design system, live.';
export const size = OG_SIZE;
export const contentType = 'image/png';

const SWATCHES = ['#635BFF', '#ff5757', '#1ed760', '#0071e3', '#d97757'];

export default async function WatchOg() {
  const fonts = await ogFonts();
  return new ImageResponse(
    (
      <Frame>
        <Brand right="Watch it read" />
        <div style={{ display: 'flex', flex: 1, alignItems: 'center', gap: 40, marginTop: 24 }}>
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', fontSize: 76, lineHeight: 1.04, letterSpacing: -3 }}>
              <span style={{ fontWeight: 400 }}>Watch the browser&nbsp;</span>
              <span style={{ fontWeight: 800 }}>read</span>
              <span style={{ fontWeight: 400 }}>&nbsp;a site</span>
            </div>
            <div style={{ display: 'flex', marginTop: 24, fontSize: 28, lineHeight: 1.4, color: C.ink2, maxWidth: 560 }}>
              Real Chromium lifts palette, type, spacing and motion into a design system, live.
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', width: 440, height: 380, borderRadius: 36, background: C.purpleSoft, padding: 24 }}>
            <div style={{ display: 'flex', flexDirection: 'column', flex: 1, borderRadius: 24, background: C.white, padding: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 12, height: 12, borderRadius: 6, background: C.navy, display: 'flex' }} />
                <div style={{ width: 12, height: 12, borderRadius: 6, background: C.navy, display: 'flex' }} />
                <div style={{ display: 'flex', marginLeft: 10, height: 30, flex: 1, borderRadius: 15, background: '#f2f2f4', alignItems: 'center', padding: '0 14px', fontSize: 18, color: C.ink2 }}>stripe.com</div>
              </div>
              <div style={{ display: 'flex', gap: 12, marginTop: 28 }}>
                {SWATCHES.map((c) => (
                  <div key={c} style={{ width: 62, height: 62, borderRadius: 16, background: c, display: 'flex' }} />
                ))}
              </div>
              <div style={{ display: 'flex', marginTop: 28, height: 14, width: '80%', borderRadius: 7, background: C.navy }} />
              <div style={{ display: 'flex', marginTop: 14, height: 14, width: '55%', borderRadius: 7, background: '#d9d9e0' }} />
              <div style={{ display: 'flex', marginTop: 'auto', alignItems: 'center', height: 44, padding: '0 20px', borderRadius: 22, background: C.lime, fontSize: 20, fontWeight: 800, color: C.navy, alignSelf: 'flex-start' }}>
                Reading colour
              </div>
            </div>
          </div>
        </div>
      </Frame>
    ),
    { ...OG_SIZE, fonts }
  );
}
