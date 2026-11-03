import { ImageResponse } from 'next/og';
import { OG_SIZE, TextCard, ogFonts } from '../og-card';

export const dynamic = 'force-static';
export const runtime = 'nodejs';
export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = "Design Debt score.";

export default async function Image() {
  const fonts = await ogFonts();
  return new ImageResponse(
    <TextCard path="designlang.app/debt" lead="Design" strong="debt" summary="How much of a site’s CSS really uses its design system, and what to consolidate." chips={["debt score","!important","near-duplicates"]} panel="purple" />,
    { ...OG_SIZE, fonts },
  );
}
