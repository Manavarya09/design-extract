import AccountView from './AccountView';

export const metadata = {
  title: 'Your account — designlang',
  robots: { index: false },
};

export default function AccountPage() {
  return (
    <main className="acct-page">
      <h1 className="acct-title">Your <strong>account</strong></h1>
      <AccountView />
    </main>
  );
}
