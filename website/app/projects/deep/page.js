import DeepView from './DeepView';

export const metadata = {
  title: 'Deep Crawl — designlang',
  robots: { index: false },
};

// The project id is read in the browser from ?id=, so the page can be exported
// as one static file.
export default function DeepPage() {
  return (
    <main className="vt-page">
      <DeepView />
    </main>
  );
}
