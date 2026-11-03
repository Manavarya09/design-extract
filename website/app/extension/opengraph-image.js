import { ImageResponse } from 'next/og';
import { OG_SIZE, TextCard, ogFonts } from '../og-card';

export const dynamic = 'force-static';
export const runtime = 'nodejs';
export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = "The designlang Chrome extension.";

export default async function Image() {
  const fonts = await ogFonts();
  return new ImageResponse(
    <TextCard path="designlang.app/extension" lead="Chrome" strong="extension" summary="Read the design system of the tab you are on and save it to your Vault." chips={["Save to project","tokens","Vault"]} panel="lime" />,
    { ...OG_SIZE, fonts },
  );
}
