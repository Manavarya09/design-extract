import JsonLd from '../components/marketing/JsonLd';
import { breadcrumbLd } from '../../lib/marketing/schema.js';
import { pageMeta } from '../../lib/seo/meta.js';
import BrandStudio from './BrandStudio';
import './brand.css';

export const metadata = pageMeta({
  title: 'Your brand: read your site’s design system and fit every component to it — designlang',
  description: 'Type your site. A real browser reads its colours, type, spacing, corners, shadows, motion, components and contrast, then every component in the designlang library takes on your brand. Free.',
  path: '/your-brand',
});

export default function BrandPage() {
  return (
    <main className="by">
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [breadcrumbLd([['designlang', '/'], ['Your brand', '/your-brand']])] }} />
      <BrandStudio />
    </main>
  );
}
