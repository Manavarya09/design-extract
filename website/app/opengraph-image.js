import { ImageResponse } from 'next/og';
import { OG_SIZE, C, Brand, Frame, ogFonts } from './og-card';

export const dynamic = 'force-static';

export const runtime = 'nodejs';
export const alt =
  'designlang: make your AI build on-brand UI, and keep it that way. Three cards list the jobs: your app in any site’s design, your AI can’t go off-brand, and know the moment a competitor changes.';
export const size = OG_SIZE;
export const contentType = 'image/png';

const TONE = {
  purple: { bg: C.purpleSoft, ink: C.navy },
  lime: { bg: C.lime, ink: C.navy },
  navy: { bg: C.navy, ink: C.white },
};

export default async function OpengraphImage() {
  const fonts = await ogFonts();
  return new ImageResponse(
    (
      <Frame>
        <Brand right="designlang.app" />
        <div style={{ display: 'flex', flex: 1, alignItems: 'center', gap: 44, marginTop: 24 }}>
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
            <div style={{ display: 'flex', fontSize: 68, lineHeight: 1.04, letterSpacing: -3, fontWeight: 800, color: C.navy }}>
              Read any website’s design system.
            </div>
            <div style={{ display: 'flex', marginTop: 24, fontSize: 26, lineHeight: 1.4, color: C.ink2, maxWidth: 560 }}>
              Colours, type and spacing as DTCG tokens, Tailwind, shadcn and rules for Cursor and Claude. Free and open source.
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', width: 440, gap: 14 }}>
            {[['npx designlang stripe.com', 'One command, no account'], ['DTCG · Tailwind · shadcn · Figma', 'Every format from one read'], ['MCP for Cursor and Claude', 'Your AI uses the real tokens']].map(([t, sub], i) => (
              <div key={t} style={{ display: 'flex', flexDirection: 'column', padding: '22px 26px', borderRadius: 28, background: i === 1 ? C.lime || '#d8f56b' : '#efeaff', color: C.navy }}>
                <div style={{ display: 'flex', fontSize: 20, fontWeight: 800, opacity: 0.7 }}>{sub}</div>
                <div style={{ display: 'flex', marginTop: 4, fontSize: 28, fontWeight: 800, letterSpacing: -1 }}>{t}</div>
              </div>
            ))}
          </div>
        </div>
      </Frame>
    ),
    { ...OG_SIZE, fonts }
  );
}
