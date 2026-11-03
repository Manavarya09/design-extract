import CompetitorProfile from './CompetitorProfile';

export const metadata = {
  title: 'Competitor profile — designlang Market Intel',
  description: 'Every change a competitor made, their pricing history, current stack and design DNA.',
  robots: { index: false },
};

export default function CompetitorPage() {
  return <main><CompetitorProfile /></main>;
}
