import DiffView from './DiffView';

export const metadata = {
  title: 'Compare snapshots — designlang',
  robots: { index: false },
};

// Both snapshot ids come from ?a= and ?b= in the browser, so this is one static page.
export default function DiffPage() {
  return (
    <main className="vt-page">
      <DiffView />
    </main>
  );
}
