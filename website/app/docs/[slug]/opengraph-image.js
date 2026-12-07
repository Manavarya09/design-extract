import { ImageResponse } from 'next/og';
import { OG_SIZE, TextCard, ogFonts } from '../../og-card';
import { DOCS, getDoc } from '../../../lib/marketing/docs.js';

export const dynamic = 'force-static';
export const runtime = 'nodejs';
export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = 'A designlang help center article: its title, group and summary.';

export function generateStaticParams() {
  return DOCS.map((d) => ({ slug: d.slug }));
}

export default async function Image({ params }) {
  const { slug } = await params;
  const d = getDoc(slug);
  const fonts = await ogFonts();
  const panel = d?.group === 'designlang Cloud' ? 'purple' : d?.group === 'Account' ? 'navy' : 'lime';
  return new ImageResponse(
    <TextCard path="designlang.app/docs" strong={d ? d.title : 'Docs'} summary={d ? d.summary : ''} chips={d ? [d.group, 'designlang docs'] : []} panel={panel} />,
    { ...OG_SIZE, fonts },
  );
}
