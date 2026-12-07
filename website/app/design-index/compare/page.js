import CompareTool from './CompareTool';
import '../../marketing.css';
import '../../launch.css';
import { pageMeta } from '../../../lib/seo/meta.js';

export const metadata = pageMeta({
  title: 'Compare two design systems — designlang',
  description: 'Two sites from the Design Index side by side: colours, fonts, type scale, spacing, corners and Slop Score.',
  path: '/design-index/compare',
});

export default function ComparePage() {
  return (
    <main>
      <section className="pg-hero">
        <div className="wrap">
          <p className="ix-optout"><a href="/design-index">Design Index</a></p>
          <h1 className="h1">Compare two <strong>design systems</strong></h1>
          <p className="lede">Any two sites in the Design Index, side by side.</p>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 32 }}><div className="wrap"><CompareTool /></div></section>
    </main>
  );
}
