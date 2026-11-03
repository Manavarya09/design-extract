import CompeteView from './CompeteView';

export const metadata = {
  title: 'Competitor watch — designlang',
  description: 'Compare your site with competitors side by side: palettes, type, spacing and accessibility side by side, who changed what this week, and trends over time.',
  robots: { index: false },
};

export default function CompetePage() {
  return (
    <main className="vt-page">
      <CompeteView />
    </main>
  );
}
