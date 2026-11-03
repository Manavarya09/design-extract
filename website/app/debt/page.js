import DebtView from './DebtView';

export const metadata = {
  title: 'Design Debt — designlang',
  description: "Score how much of a site's CSS uses its design tokens, find near-duplicates and !important hotspots, and get a ranked cleanup plan.",
};

export default function DebtPage() {
  return (
    <main>
      <DebtView />
    </main>
  );
}
