import { ImageResponse } from 'next/og';
import { OG_SIZE, TextCard, ogFonts } from '../og-card';

export const dynamic = 'force-static';
export const runtime = 'nodejs';
export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = "designlang Motion: motion tokens read from a website.";

export default async function Image() {
  const fonts = await ogFonts();
  return new ImageResponse(
    <TextCard path="designlang.app/motion" lead="Read a site’s" strong="motion" summary="Durations, easing curves and keyframes, extracted from the live page." chips={["cubic-bezier(.25,.46,.45,.94)","160ms","motion-tokens.json"]} panel="navy" />,
    { ...OG_SIZE, fonts },
  );
}
