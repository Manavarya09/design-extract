import { ImageResponse } from 'next/og';
import { OG_SIZE, TextCard, ogFonts } from '../og-card';

export const dynamic = 'force-static';
export const runtime = 'nodejs';
export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = "designlang Studio: live design-system editing.";

export default async function Image() {
  const fonts = await ogFonts();
  return new ImageResponse(
    <TextCard path="designlang.app/studio" lead="Edit a design system" strong="live" summary="Change colors, type and spacing on a real page, then export the tokens." chips={["--color-primary","Tailwind","DTCG"]} panel="purple" />,
    { ...OG_SIZE, fonts },
  );
}
