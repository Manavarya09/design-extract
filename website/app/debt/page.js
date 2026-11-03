import DebtView from './DebtView';

export const metadata = {
  title: 'Design Debt — designlang',
  description: 'Score how much of a site is tokenised, find near-duplicate values and !important hotspots, and get a ranked consolidation plan. Free in the CLI; history, trends and a cleanup PR bot in Pro.',
};

export default function DebtPage() {
  return (
    <main>
      <DebtView />
    </main>
  );
}
