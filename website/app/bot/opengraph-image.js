import { ImageResponse } from 'next/og';
import { OG_SIZE, TextCard, ogFonts } from '../og-card';

export const dynamic = 'force-static';
export const runtime = 'nodejs';
export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = "About the designlang bot.";

export default async function Image() {
  const fonts = await ogFonts();
  return new ImageResponse(
    <TextCard path="designlang.app/bot" lead="The designlang" strong="bot" summary="What the crawler reads, how often, and how to stop it." chips={["robots.txt","User-Agent: designlang","Monitors"]} panel="navy" />,
    { ...OG_SIZE, fonts },
  );
}
