import BulkView from './BulkView';

export const metadata = {
  title: 'Bulk extraction — designlang',
  description: 'Queue a list of pages and read them in the background.',
  robots: { index: false },
};

export default function BulkPage() {
  return (
    <main className="vt-page">
      <BulkView />
    </main>
  );
}
