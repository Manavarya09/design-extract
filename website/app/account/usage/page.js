import UsageView from './UsageView';

export const metadata = {
  title: 'Usage — designlang',
  description: 'Your credits, daily usage, what used them, invoices and plan limits.',
  robots: { index: false },
};

export default function UsagePage() {
  return (
    <main className="vt-page">
      <UsageView />
    </main>
  );
}
