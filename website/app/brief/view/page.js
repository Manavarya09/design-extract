import BriefView from './BriefView';
import '../../intel/intel.css';

// /brief/<id> is rewritten here (next.config.mjs; _redirects on the static
// site), and the id is read from the address in the browser.
export const metadata = {
  title: 'What changed in your market this week',
  description: 'A weekly competitive brief from designlang Market Intel.',
  robots: { index: false },
};

export default function BriefPage() {
  return <main><BriefView /></main>;
}
