import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { OG_SIZE, C, Brand, ogFonts } from './og-card';

export const dynamic = 'force-static';

export const runtime = 'nodejs';
export const alt =
  'designlang: read any website’s design system. An oil painting of a designer holding a fan of colour swatches, beside the headline.';
export const size = OG_SIZE;
export const contentType = 'image/png';

// The painting fills the card; its left side is plain lime wall, which holds the text.
export default async function OpengraphImage() {
  const [fonts, art] = await Promise.all([
    ogFonts(),
    readFile(path.join(process.cwd(), 'public/art/og-bg.jpg')),
  ]);
  const src = `data:image/jpeg;base64,${art.toString('base64')}`;
  return new ImageResponse(
    (
      <div style={{ display: 'flex', position: 'relative', width: '100%', height: '100%', background: C.lime }}>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        <img src={src} width={1200} height={630} style={{ position: 'absolute', left: 0, top: 0, width: 1200, height: 630 }} />
        <div style={{ display: 'flex', flexDirection: 'column', position: 'relative', width: 620, height: '100%', padding: '56px 0 56px 64px' }}>
          <Brand />
          <div style={{ display: 'flex', flexDirection: 'column', marginTop: 'auto' }}>
            <div style={{ display: 'flex', fontSize: 70, lineHeight: 1.02, letterSpacing: -3, fontWeight: 800, color: C.navy }}>
              Read any website’s design system.
            </div>
            <div style={{ display: 'flex', marginTop: 22, fontSize: 26, lineHeight: 1.4, color: C.navy, opacity: 0.8, maxWidth: 520 }}>
              Colours, type and spacing as tokens for Tailwind, Figma and your AI editor. Free and open source.
            </div>
            <div style={{ display: 'flex', marginTop: 28, alignSelf: 'flex-start', padding: '14px 24px', borderRadius: 999, background: C.navy, color: C.white, fontSize: 24, fontWeight: 600 }}>
              npx designlang stripe.com
            </div>
          </div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts }
  );
}
