import OverviewView from './OverviewView';

export const metadata = {
  title: 'Overview — designlang',
  description: 'This month’s allowances, your latest re-themes, brand score, competitor brief, projects and monitor alerts.',
  robots: { index: false },
};

export default function DashboardPage() {
  return (
    <main>
      <OverviewView />
    </main>
  );
}
