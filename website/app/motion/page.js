import { SITE_URL } from '../seo-config';
import MotionAnalyzer from './MotionAnalyzer';

export const metadata = {
  title: 'designlang Motion — extract & analyze a website’s motion language',
  description: "Extract a website's motion language: transition durations, easing curves, keyframes and scroll effects, exported as motion tokens.",
  alternates: { canonical: `${SITE_URL}/motion` },
  openGraph: {
    title: 'designlang Motion — analyze a website’s motion language',
    description: 'Easing curves, durations, springs, keyframes, scroll-linked motion and a feel fingerprint — extracted from any URL.',
    url: `${SITE_URL}/motion`,
  },
};

export default function MotionPage() {
  return <MotionAnalyzer />;
}
