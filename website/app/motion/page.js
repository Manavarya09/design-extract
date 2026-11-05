import MotionAnalyzer from './MotionAnalyzer';
import { pageMeta } from '../../lib/seo/meta.js';

export const metadata = pageMeta({
  title: 'designlang Motion: extract a website’s motion language',
  description: "Extract a website's motion language: transition durations, easing curves, keyframes and scroll effects, exported as motion tokens.",
  path: '/motion',
  ownImage: true,
});

export default function MotionPage() {
  return <MotionAnalyzer />;
}
