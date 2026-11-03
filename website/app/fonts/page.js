import FontsView from './FontsView';

export const metadata = {
  title: 'Fonts — designlang',
  description: 'Identify the web fonts a site loads, check their licences, and find the closest free alternatives with copy-ready CSS.',
  robots: { index: false },
};

export default function FontsPage() {
  return (
    <main className="vt-page">
      <FontsView />
    </main>
  );
}
