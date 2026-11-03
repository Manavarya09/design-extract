import DocsView from './DocsView';

export const metadata = {
  title: 'Docs site — designlang',
  robots: { index: false },
};

// The project id is read in the browser from ?id=, so the page can be exported
// as one static file.
export default function DocsPage() {
  return (
    <main className="vt-page">
      <DocsView />
    </main>
  );
}
