import HistoryView from './HistoryView';

export const metadata = {
  title: 'Design Time Machine — designlang',
  description: 'See how a site\'s palette, typefaces and logo evolved over the years, read from the Internet Archive.',
  robots: { index: false },
};

// The history id (?id=) or share token (?share=) is read in the browser, so the
// page can be exported as one static file.
export default function HistoryPage() {
  return (
    <main className="vt-page tm-page">
      <HistoryView />
    </main>
  );
}
