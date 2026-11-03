import GuidelinesView from './GuidelinesView';

export const metadata = {
  title: 'Brand guidelines — designlang',
  description: 'A brand guidelines document written from a saved design system, where every claim cites a measured value.',
  robots: { index: false },
};

// The project id is read in the browser from ?id=, so the page can be
// exported as one static file.
export default function GuidelinesPage() {
  return (
    <main className="vt-page">
      <GuidelinesView />
    </main>
  );
}
