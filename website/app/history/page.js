import HistoryView from './HistoryView';

export const metadata = {
  title: 'History — designlang',
  description: 'Every site you have read, with a way to open or repeat each one.',
  robots: { index: false },
};

export default function HistoryPage() {
  return (
    <main className="vt-page">
      <HistoryView />
    </main>
  );
}
