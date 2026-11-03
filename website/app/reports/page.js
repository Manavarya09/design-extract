import ReportsView from './ReportsView';

export const metadata = {
  title: 'Client reports — designlang',
  description: 'Branded design audits to send to clients.',
  robots: { index: false },
};

export default function ReportsPage() {
  return (
    <main className="vt-page">
      <ReportsView />
    </main>
  );
}
