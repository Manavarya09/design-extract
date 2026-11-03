import JoinView from './JoinView';

export const metadata = {
  title: 'Join a workspace — designlang',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

export default function JoinPage() {
  return (
    <main className="vt-page">
      <JoinView />
    </main>
  );
}
