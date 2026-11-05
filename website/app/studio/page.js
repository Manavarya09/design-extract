import StudioPlayground from './StudioPlayground';
import { pageMeta } from '../../lib/seo/meta.js';

export const metadata = pageMeta({
  title: 'Studio: edit a website’s design system live, then export',
  description: "Edit a website's design system live in the browser (colors, type and spacing), then export it as DTCG tokens, Tailwind or CSS.",
  path: '/studio',
  ownImage: true,
});

export default function StudioPage() {
  return <StudioPlayground />;
}
