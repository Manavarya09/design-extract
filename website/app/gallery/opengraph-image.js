import { ImageResponse } from 'next/og';
import { OG_SIZE, TextCard, ogFonts } from '../og-card';

export const dynamic = 'force-static';
export const runtime = 'nodejs';
export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = "The designlang gallery of extracted brands.";

export default async function Image() {
  const fonts = await ogFonts();
  return new ImageResponse(
    <TextCard path="designlang.app/gallery" lead="Brand" strong="gallery" summary="Real extractions of product websites: tokens, brand books, motion and prompt packs." chips={["stripe.com","linear.app","vercel.com"]} panel="lime" />,
    { ...OG_SIZE, fonts },
  );
}
