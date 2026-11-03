import { SITE_URL } from '../seo-config';
import StudioPlayground from './StudioPlayground';

export const metadata = {
  title: 'Studio — edit a website’s design system live, then export',
  description: "Edit a website's design system live in the browser (colors, type and spacing), then export it as DTCG tokens, Tailwind or CSS.",
  alternates: { canonical: `${SITE_URL}/studio` },
  openGraph: {
    title: 'Studio — edit a website’s design system live',
    description: 'Extract any site, edit its tokens in an inspector, watch real components restyle instantly, and export DTCG / CSS / Tailwind.',
    url: `${SITE_URL}/studio`,
  },
};

export default function StudioPage() {
  return <StudioPlayground />;
}
