import { ImageResponse } from 'next/og';
import { OG_SIZE, TextCard, ogFonts } from '../og-card';

export const dynamic = 'force-static';
export const runtime = 'nodejs';
export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = "designlang features: a headline and three chips naming parts of the product.";

export default async function Image() {
  const fonts = await ogFonts();
  return new ImageResponse(
    <TextCard path="designlang.app/features" lead="Every" strong="feature" summary="The free CLI and designlang Cloud: monitoring, Time Machine, Brand Context, Deep Crawl and more." chips={["npx designlang <url>","designlang mcp","Monitoring"]} panel="purple" />,
    { ...OG_SIZE, fonts },
  );
}
