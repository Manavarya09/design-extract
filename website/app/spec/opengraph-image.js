import { ImageResponse } from 'next/og';
import { OG_SIZE, TextCard, ogFonts } from '../og-card';

export const dynamic = 'force-static';
export const runtime = 'nodejs';
export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = "The DESIGN.md specification.";

export default async function Image() {
  const fonts = await ogFonts();
  return new ImageResponse(
    <TextCard path="designlang.app/spec" lead="The DESIGN.md" strong="spec" summary="A plain markdown format for a design system that people and AI agents can both read." chips={["DESIGN.md","tokens","components"]} panel="lime" />,
    { ...OG_SIZE, fonts },
  );
}
