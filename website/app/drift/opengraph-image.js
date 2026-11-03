import { ImageResponse } from 'next/og';
import { OG_SIZE, TextCard, ogFonts } from '../og-card';

export const dynamic = 'force-static';
export const runtime = 'nodejs';
export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = "The designlang drift leaderboard.";

export default async function Image() {
  const fonts = await ogFonts();
  return new ImageResponse(
    <TextCard path="designlang.app/drift" lead="Drift" strong="leaderboard" summary="How far live sites have drifted from their own design tokens." chips={["drift score","OKLab","tokens"]} panel="purple" />,
    { ...OG_SIZE, fonts },
  );
}
