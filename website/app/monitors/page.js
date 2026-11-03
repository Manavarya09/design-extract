import MonitorsPanel from './MonitorsPanel';

export const metadata = {
  title: 'Monitors — designlang',
  description: 'Get an email when a site you watch really changes its design.',
  robots: { index: false },
};

export default function MonitorsPage() {
  return (
    <main className="acct-page">
      <h1 className="acct-title">Your <strong>monitors</strong></h1>
      <MonitorsPanel />
    </main>
  );
}
