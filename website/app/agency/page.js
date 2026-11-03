import AgencyView from './AgencyView';

export const metadata = {
  title: 'Agency — designlang',
  description: 'White-label client reports and sites behind a login.',
  robots: { index: false },
};

export default function AgencyPage() {
  return (
    <main className="vt-page">
      <AgencyView />
    </main>
  );
}
