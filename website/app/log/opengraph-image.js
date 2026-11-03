import { ImageResponse } from 'next/og';
import { OG_SIZE, TextCard, ogFonts } from '../og-card';

export const dynamic = 'force-static';
export const runtime = 'nodejs';
export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = "Public design changelogs on designlang.";

export default async function Image() {
  const fonts = await ogFonts();
  return new ImageResponse(
    <TextCard path="designlang.app/log" lead="Public design" strong="changelogs" summary="A history of confirmed design changes on live websites, before and after." chips={["colors","type","spacing"]} panel="purple" />,
    { ...OG_SIZE, fonts },
  );
}
