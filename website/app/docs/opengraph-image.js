import { ImageResponse } from 'next/og';
import { OG_SIZE, C, Brand, Frame, ogFonts } from '../og-card';

export const dynamic = 'force-static';
export const runtime = 'nodejs';
export const alt = 'designlang docs: a help center for the CLI and designlang Cloud, with a lime panel of command-line text.';
export const size = OG_SIZE;
export const contentType = 'image/png';

export default async function Image() {
  const fonts = await ogFonts();
  return new ImageResponse(
    (
      <Frame>
        <Brand right="designlang.app/docs" />
        <div style={{ display: 'flex', flex: 1, alignItems: 'center', gap: 40, marginTop: 24 }}>
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', fontSize: 84, lineHeight: 1.04, letterSpacing: -3, color: C.navy }}>
              <span style={{ fontWeight: 400 }}>Help&nbsp;</span>
              <span style={{ fontWeight: 800 }}>center</span>
            </div>
            <div style={{ display: 'flex', marginTop: 24, fontSize: 28, lineHeight: 1.4, color: C.ink2, maxWidth: 560 }}>
              The CLI, MCP, the GitHub Action, the Figma plugin, the API and every Cloud feature.
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 16, width: 400, height: 360, borderRadius: 40, background: C.lime, padding: 36 }}>
            <div style={{ display: 'flex', padding: '16px 22px', borderRadius: 18, background: C.navy, color: C.white, fontSize: 26, fontWeight: 800 }}>npx designlang stripe.com</div>
            <div style={{ display: 'flex', padding: '16px 22px', borderRadius: 18, background: C.white, color: C.navy, fontSize: 26, fontWeight: 800 }}>designlang mcp</div>
            <div style={{ display: 'flex', padding: '16px 22px', borderRadius: 18, background: C.purpleSoft, color: C.navy, fontSize: 26, fontWeight: 800 }}>designlang check src</div>
          </div>
        </div>
      </Frame>
    ),
    { ...OG_SIZE, fonts },
  );
}
