import SearchView from './SearchView';

export const metadata = {
  title: 'Token search — designlang',
  description: 'Find every project that uses a colour or a font, or the nearest colour to one.',
  robots: { index: false },
};

export default function SearchPage() {
  return (
    <main className="vt-page">
      <SearchView />
    </main>
  );
}
