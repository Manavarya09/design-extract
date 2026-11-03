import SystemView from './SystemView';

export const metadata = {
  title: 'Token system — designlang',
  description: 'Rebuild a site as a 3-tier token system with a WCAG-checked dark mode. Tune the brand hue, ramp curve and contrast target with a live preview.',
  robots: { index: false },
};

// The system id (?id=) or the project to build one for (?project=) is read in
// the browser, so the page can be exported as one static file.
export default function SystemPage() {
  return (
    <main className="vt-page">
      <SystemView />
    </main>
  );
}
