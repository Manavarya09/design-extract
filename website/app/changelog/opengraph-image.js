import { ImageResponse } from 'next/og';
import { OG_SIZE, TextCard, ogFonts } from '../og-card';

export const dynamic = 'force-static';
export const runtime = 'nodejs';
export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = "The designlang changelog.";

export default async function Image() {
  const fonts = await ogFonts();
  return new ImageResponse(
    <TextCard path="designlang.app/changelog" lead="What’s" strong="new" summary="Every designlang release: CLI, MCP server, Cloud and the website." chips={["npm i designlang","v13","CHANGELOG.md"]} panel="lime" />,
    { ...OG_SIZE, fonts },
  );
}
