import { ImageResponse } from 'next/og';
import { OG_SIZE, TextCard, ogFonts } from '../og-card';

export const dynamic = 'force-static';
export const runtime = 'nodejs';
export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = "designlang guides.";

export default async function Image() {
  const fonts = await ogFonts();
  return new ImageResponse(
    <TextCard path="designlang.app/guides" lead="Guides with" strong="real output" summary="Extract tokens, build a Tailwind or shadcn theme, keep Cursor and Claude on-brand." chips={["npx designlang stripe.com","--framework shadcn","designlang mcp"]} panel="lime" />,
    { ...OG_SIZE, fonts },
  );
}
