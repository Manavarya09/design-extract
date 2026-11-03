import ShareView from './ShareView';

export const metadata = {
  title: 'Shared design — designlang',
  description: 'A read-only view of a design system shared from designlang.',
  robots: { index: false, follow: false },
};

// The token is read in the browser from ?t=, so the page is one static file.
export default function SharePage() {
  return (
    <main className="vt-page">
      <ShareView />
    </main>
  );
}
