import { ImageResponse } from 'next/og';
import { OG_SIZE, TextCard, ogFonts } from '../../og-card';
import { GUIDES, getGuide } from '../../../lib/marketing/guides.js';

export const dynamic = 'force-static';
export const runtime = 'nodejs';
export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = 'A designlang guide: its title and the real commands it uses.';

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

// The first few distinct commands in the guide, for the chips.
function commands(g) {
  const out = [];
  for (const [type, text] of g.blocks) {
    if (type !== 'code') continue;
    const line = String(text).split('\n').find((l) => /^(npx )?designlang\b/.test(l.trim()));
    if (line && line.length <= 34 && !out.includes(line.trim())) out.push(line.trim());
    if (out.length === 3) break;
  }
  return out.length ? out : ['npx designlang stripe.com'];
}

export default async function Image({ params }) {
  const { slug } = await params;
  const g = getGuide(slug);
  const fonts = await ogFonts();
  const words = (g?.metaTitle || '').split(' ');
  const cut = Math.ceil(words.length / 2);
  return new ImageResponse(
    <TextCard path="designlang.app/guides" lead={words.slice(0, cut).join(' ')} strong={words.slice(cut).join(' ')} chips={g ? commands(g) : []} panel="lime" />,
    { ...OG_SIZE, fonts },
  );
}
