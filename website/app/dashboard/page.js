import DashboardView from './DashboardView';

export const metadata = {
  title: 'Dashboard — designlang',
  description: 'Your projects, recent reads, credits, monitors and share links in one place.',
  robots: { index: false },
};

export default function DashboardPage() {
  return (
    <main className="vt-page">
      <DashboardView />
    </main>
  );
}
