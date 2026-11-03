import { ImageResponse } from 'next/og';
import { OG_SIZE, TextCard, ogFonts } from '../../og-card';

export const dynamic = 'force-static';
export const runtime = 'nodejs';
export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = "designlang MCP server launch.";

export default async function Image() {
  const fonts = await ogFonts();
  return new ImageResponse(
    <TextCard path="designlang.app/blog/mcp-launch" lead="designlang on" strong="MCP" summary="Claude Code, Cursor and Windsurf read a site’s design system as native tools." chips={["designlang mcp","Cursor","Claude Code"]} panel="purple" />,
    { ...OG_SIZE, fonts },
  );
}
