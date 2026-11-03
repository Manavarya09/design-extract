import EmbedCard from './EmbedCard';

// Meant for an iframe on someone else's site; never indexed itself.
export const metadata = {
  title: 'Latest design change — designlang',
  robots: { index: false, follow: false },
};

export default function EmbedPage() {
  return <EmbedCard />;
}
