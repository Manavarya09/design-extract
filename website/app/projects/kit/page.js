import KitView from './KitView';

export const metadata = {
  title: 'UI kit — designlang',
  description: 'A React and Tailwind kit generated from a saved design system, with a fidelity score measured against the real site.',
  robots: { index: false },
};

// The project id is read in the browser from ?id=, so the page can be exported
// as one static file.
export default function KitPage() {
  return (
    <main className="vt-page">
      <KitView />
    </main>
  );
}
