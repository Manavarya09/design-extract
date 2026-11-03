import { ImageResponse } from 'next/og';
import { OG_SIZE, TextCard, ogFonts } from '../og-card';

export const dynamic = 'force-static';
export const runtime = 'nodejs';
export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = "Build with designlang.";

export default async function Image() {
  const fonts = await ogFonts();
  return new ImageResponse(
    <TextCard path="designlang.app/build" lead="Build from a" strong="design system" summary="Turn extracted tokens into a working starter app." chips={["tokens","Next.js","Tailwind"]} panel="navy" />,
    { ...OG_SIZE, fonts },
  );
}
