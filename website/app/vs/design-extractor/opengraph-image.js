import { ImageResponse } from 'next/og';
import { OG_SIZE, TextCard, ogFonts } from '../../og-card';

export const dynamic = 'force-static';
export const runtime = 'nodejs';
export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = "designlang compared with design-extractor.com.";

export default async function Image() {
  const fonts = await ogFonts();
  return new ImageResponse(
    <TextCard path="designlang.app/vs/design-extractor" lead="designlang vs" strong="design-extractor" summary="An open-source CLI against a hosted extractor, compared on outputs and price." chips={["MIT licensed","no signup","DTCG"]} panel="lime" />,
    { ...OG_SIZE, fonts },
  );
}
