import { ImageResponse } from 'next/og';
import { OG_SIZE, C, Brand, Frame, ogFonts } from '../../og-card';
import { FEATURE_ORDER, getFeature } from '../../../lib/marketing/features.js';
import { jobForFeature } from '../../../lib/marketing/jobs.js';

export const dynamic = 'force-static';
export const runtime = 'nodejs';
export const size = OG_SIZE;
export const contentType = 'image/png';

export function generateStaticParams() {
  return FEATURE_ORDER.map((slug) => ({ slug }));
}

export const alt = 'designlang feature card: the job it belongs to, the feature name and a one-line summary beside a coloured panel.';

const PANEL = { purple: C.purpleSoft, lime: C.lime, grey: C.white, white: C.white, navy: C.navy };

export default async function Image({ params }) {
  const { slug } = await params;
  const f = getFeature(slug);
  const fonts = await ogFonts();
  const name = f ? f.name : 'designlang';
  const summary = f ? f.summary : '';
  const planned = f?.status === 'planned';
  const dark = f?.tone === 'navy';
  const job = f ? jobForFeature(f.slug) : null;
  return new ImageResponse(
    (
      <Frame>
        <Brand right={job ? job.title : 'designlang.app/features'} />
        <div style={{ display: 'flex', flex: 1, alignItems: 'center', gap: 40, marginTop: 24 }}>
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', height: 40, padding: '0 18px', borderRadius: 999, background: planned ? '#ece2fc' : C.lime, fontSize: 22, fontWeight: 800, color: planned ? '#6d3fc4' : C.navy, alignSelf: 'flex-start' }}>
              {planned ? 'Planned' : f ? f.plan : ''}
            </div>
            <div style={{ display: 'flex', marginTop: 22, fontSize: 84, lineHeight: 1.02, letterSpacing: -3, fontWeight: 800, color: C.navy }}>{name}</div>
            <div style={{ display: 'flex', marginTop: 22, fontSize: 30, lineHeight: 1.35, color: C.ink2, maxWidth: 640 }}>{summary}</div>
          </div>
          <div style={{ display: 'flex', width: 340, height: 340, borderRadius: 40, background: PANEL[f?.tone] || C.lime, alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ display: 'flex', width: 220, height: 220, borderRadius: 32, background: dark ? C.purple : C.navy, alignItems: 'center', justifyContent: 'center', fontSize: 110, fontWeight: 800, color: dark ? C.navy : C.lime }}>
              {name.charAt(0)}
            </div>
          </div>
        </div>
      </Frame>
    ),
    { ...OG_SIZE, fonts },
  );
}
