import TokensView from './TokensView';

export const metadata = {
  title: 'Token Explorer — designlang',
  description: 'Browse, search and copy every colour, font, spacing, radius, shadow and motion token in a saved snapshot.',
  robots: { index: false },
};

// The snapshot id is read in the browser from ?id=, so the page can be
// exported as one static file.
export default function TokensPage() {
  return (
    <main className="vt-page">
      <TokensView />
    </main>
  );
}
